import { readFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { logger } from './logger.js';

export interface SpecForgeConfig {
  projectName: string;
  openapiSpec: string;
  framework: 'fastify' | 'express';
  database: 'prisma' | 'none';
  authType: 'jwt' | 'none';
  rateLimit: {
    max: number;
    timeWindow: string;
  };
  includeDocker: boolean;
  includeCicd: boolean;
  plugins: string[];
}

export function loadConfig(configPath: string | null, outputDir: string): SpecForgeConfig {
  if (configPath && existsSync(configPath)) {
    const raw = readFileSync(configPath, 'utf-8');
    return JSON.parse(raw) as SpecForgeConfig;
  }

  const localConfig = join(process.cwd(), 'specforge.config.json');
  if (existsSync(localConfig)) {
    const raw = readFileSync(localConfig, 'utf-8');
    return JSON.parse(raw) as SpecForgeConfig;
  }

  return {
    projectName: 'my-api',
    openapiSpec: 'api.yaml',
    framework: 'fastify',
    database: 'prisma',
    authType: 'jwt',
    rateLimit: { max: 100, timeWindow: '1 minute' },
    includeDocker: true,
    includeCicd: true,
    plugins: [],
  };
}
