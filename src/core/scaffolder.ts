import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { logger } from './logger.js';

export function createProject(outputDir: string, config: Record<string, unknown>): void {
  mkdirSync(outputDir, { recursive: true });

  writeFileSync(
    join(outputDir, 'specforge.config.json'),
    JSON.stringify(config, null, 2),
    'utf-8',
  );

  logger.success(`Project scaffolded at ${outputDir}`);
}
