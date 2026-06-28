import inquirer from 'inquirer';
import { join, resolve } from 'node:path';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createProject } from '../../core/scaffolder.js';
import { logger } from '../../core/logger.js';

export async function initAction(options: { output: string }) {
  const outputDir = resolve(options.output);

  if (existsSync(outputDir)) {
    const { overwrite } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'overwrite',
        message: `Directory ${outputDir} already exists. Overwrite?`,
        default: false,
      },
    ]);
    if (!overwrite) {
      logger.info('Aborted.');
      process.exit(0);
    }
  }

  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'projectName',
      message: 'Project name:',
      default: 'my-api',
      validate: (v: string) => /^[a-z0-9_-]+$/i.test(v) || 'Must be a valid npm package name',
    },
    {
      type: 'input',
      name: 'openapiSpec',
      message: 'Path to OpenAPI spec file (YAML or JSON):',
      default: './api.yaml',
      validate: (v: string) => v.length > 0 || 'Path is required',
    },
    {
      type: 'list',
      name: 'framework',
      message: 'Target framework:',
      choices: [
        { name: 'Fastify (recommended)', value: 'fastify' },
        { name: 'Express', value: 'express' },
      ],
      default: 'fastify',
    },
    {
      type: 'list',
      name: 'database',
      message: 'Database ORM:',
      choices: [
        { name: 'Prisma + PostgreSQL (recommended)', value: 'prisma' },
        { name: 'None', value: 'none' },
      ],
      default: 'prisma',
    },
    {
      type: 'list',
      name: 'authType',
      message: 'Authentication:',
      choices: [
        { name: 'JWT (recommended)', value: 'jwt' },
        { name: 'None', value: 'none' },
      ],
      default: 'jwt',
    },
    {
      type: 'input',
      name: 'rateLimitMax',
      message: 'Rate limit max requests per window:',
      default: '100',
      validate: (v: string) => !isNaN(Number(v)) || 'Must be a number',
    },
    {
      type: 'input',
      name: 'rateLimitWindow',
      message: 'Rate limit time window (e.g. "1 minute"):',
      default: '1 minute',
    },
    {
      type: 'confirm',
      name: 'includeDocker',
      message: 'Include Docker Compose setup?',
      default: true,
    },
    {
      type: 'confirm',
      name: 'includeCicd',
      message: 'Include CI/CD pipeline templates?',
      default: true,
    },
  ]);

  const config = {
    projectName: answers.projectName,
    openapiSpec: answers.openapiSpec,
    framework: answers.framework,
    database: answers.database,
    authType: answers.authType,
    rateLimit: {
      max: parseInt(answers.rateLimitMax, 10),
      timeWindow: answers.rateLimitWindow,
    },
    includeDocker: answers.includeDocker,
    includeCicd: answers.includeCicd,
    plugins: [] as string[],
  };

  mkdirSync(outputDir, { recursive: true });

  writeFileSync(
    join(outputDir, 'specforge.config.json'),
    JSON.stringify(config, null, 2),
    'utf-8',
  );

  logger.success(`Initialized SpecForge project at ${outputDir}`);
  logger.info('Run `specforge generate <spec-file> -o <output>` to generate your API');
}
