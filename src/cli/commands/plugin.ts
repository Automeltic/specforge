import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { logger } from '../../core/logger.js';

export async function pluginAction(
  action: string,
  name: string | undefined,
  options: { path?: string },
) {
  switch (action) {
    case 'list': {
      const configPath = resolve('specforge.config.json');
      if (!existsSync(configPath)) {
        logger.warn('No specforge.config.json found in current directory');
        return;
      }
      const config = JSON.parse(await import('node:fs').then(fs => fs.readFileSync(configPath, 'utf-8')));
      if (config.plugins && config.plugins.length > 0) {
        logger.info('Installed plugins:');
        for (const plugin of config.plugins) {
          logger.info(`  - ${plugin}`);
        }
      } else {
        logger.info('No plugins installed');
      }
      break;
    }
    case 'add': {
      if (!name) {
        logger.error('Plugin name is required');
        process.exit(1);
      }
      const configPath = resolve('specforge.config.json');
      if (!existsSync(configPath)) {
        logger.error('No specforge.config.json found. Run `specforge init` first.');
        process.exit(1);
      }
      const { readFileSync, writeFileSync } = await import('node:fs');
      const config = JSON.parse(readFileSync(configPath, 'utf-8'));
      if (!config.plugins) config.plugins = [];
      const pluginPath = options.path || name;
      if (!config.plugins.includes(pluginPath)) {
        config.plugins.push(pluginPath);
        writeFileSync(configPath, JSON.stringify(config, null, 2));
        logger.success(`Added plugin: ${pluginPath}`);
      } else {
        logger.warn(`Plugin already installed: ${pluginPath}`);
      }
      break;
    }
    case 'remove': {
      if (!name) {
        logger.error('Plugin name is required');
        process.exit(1);
      }
      const configPath = resolve('specforge.config.json');
      if (!existsSync(configPath)) {
        logger.error('No specforge.config.json found');
        process.exit(1);
      }
      const { readFileSync, writeFileSync } = await import('node:fs');
      const config = JSON.parse(readFileSync(configPath, 'utf-8'));
      if (config.plugins) {
        config.plugins = config.plugins.filter((p: string) => p !== name);
        writeFileSync(configPath, JSON.stringify(config, null, 2));
        logger.success(`Removed plugin: ${name}`);
      }
      break;
    }
    default:
      logger.error(`Unknown action: ${action}. Use: list, add, remove`);
      process.exit(1);
  }
}
