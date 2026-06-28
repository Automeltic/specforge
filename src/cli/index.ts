#!/usr/bin/env node
import { Command } from 'commander';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { initAction } from './commands/init.js';
import { generateAction } from './commands/generate.js';
import { pluginAction } from './commands/plugin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const require = createRequire(import.meta.url);
const pkg = JSON.parse(readFileSync(join(__dirname, '../../package.json'), 'utf-8'));

const program = new Command();

program
  .name('specforge')
  .description('Generate production-ready RESTful APIs from OpenAPI specs in seconds')
  .version(pkg.version);

program
  .command('init')
  .description('Initialize a new SpecForge project with interactive prompts')
  .option('-o, --output <dir>', 'Output directory', './my-api')
  .action(initAction);

program
  .command('generate')
  .description('Generate API from an OpenAPI specification')
  .argument('<spec-file>', 'Path to OpenAPI spec file (YAML or JSON)')
  .option('-o, --output <dir>', 'Output directory', './generated-api')
  .option('-c, --config <path>', 'Path to specforge config file')
  .option('-w, --watch', 'Watch spec file for changes and regenerate', false)
  .option('--skip-install', 'Skip npm install after generation', false)
  .action(generateAction);

program
  .command('plugin')
  .description('Manage SpecForge plugins')
  .argument('<action>', 'Action to perform: list, add, remove')
  .argument('[name]', 'Plugin name')
  .option('-p, --path <path>', 'Path to plugin file')
  .action(pluginAction);

program.parse(process.argv);
