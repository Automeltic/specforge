import { readFileSync, watchFile } from 'node:fs';
import { resolve, dirname } from 'node:path';
import yaml from 'js-yaml';
import { parseOpenApiSpec } from '../../core/spec-parser.js';
import { generateProject } from '../../core/generator.js';
import { loadConfig } from '../../core/config.js';
import { logger } from '../../core/logger.js';
import { PluginManager } from '../../core/plugin-manager.js';

export async function generateAction(
  specFile: string,
  options: {
    output: string;
    config?: string;
    watch: boolean;
    skipInstall: boolean;
  },
) {
  const specPath = resolve(specFile);
  const outputDir = resolve(options.output);
  const configPath = options.config ? resolve(options.config) : null;

  const config = loadConfig(configPath, outputDir);

  const doGenerate = async () => {
    try {
      logger.info(`Reading spec from ${specPath}`);
      const raw = readFileSync(specPath, 'utf-8');
      const spec = specPath.endsWith('.json') ? JSON.parse(raw) : yaml.load(raw);

      const parsed = parseOpenApiSpec(spec);

      const pluginManager = new PluginManager();
      for (const pluginPath of config.plugins) {
        await pluginManager.load(pluginPath);
      }

      await pluginManager.runHook('beforeGenerate', { spec: parsed, config });

      await generateProject(parsed, config, outputDir, options.skipInstall);

      await pluginManager.runHook('afterGenerate', { spec: parsed, config, outputDir });

      logger.success(`API generated at ${outputDir}`);
      logger.info(`Run: cd ${outputDir} && npm run dev`);
    } catch (err) {
      logger.error(`Generation failed: ${(err as Error).message}`);
      if (!options.watch) process.exit(1);
    }
  };

  await doGenerate();

  if (options.watch) {
    logger.info(`Watching ${specPath} for changes...`);
    watchFile(specPath, { interval: 1000 }, async () => {
      logger.info('Spec changed, regenerating...');
      await doGenerate();
    });
  }
}
