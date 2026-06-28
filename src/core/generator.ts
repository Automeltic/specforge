import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execSync } from 'node:child_process';
import { TemplateEngine } from './template-engine.js';
import { logger } from './logger.js';
import type { ParsedSpec } from './spec-parser.js';
import type { SpecForgeConfig } from './config.js';

export async function generateProject(
  spec: ParsedSpec,
  config: SpecForgeConfig,
  outputDir: string,
  skipInstall: boolean,
): Promise<void> {
  const engine = new TemplateEngine();

  mkdirSync(outputDir, { recursive: true });
  mkdirSync(join(outputDir, 'src'), { recursive: true });
  mkdirSync(join(outputDir, 'src', 'routes'), { recursive: true });
  mkdirSync(join(outputDir, 'src', 'middleware'), { recursive: true });
  mkdirSync(join(outputDir, 'src', 'plugins'), { recursive: true });
  mkdirSync(join(outputDir, 'src', 'config'), { recursive: true });
  mkdirSync(join(outputDir, 'prisma'), { recursive: true });

  if (config.includeDocker) {
    mkdirSync(join(outputDir, 'docker'), { recursive: true });
  }

  const templateData = {
    projectName: config.projectName,
    framework: config.framework,
    database: config.database,
    authType: config.authType,
    rateLimit: config.rateLimit,
    includeDocker: config.includeDocker,
    includeCicd: config.includeCicd,
    spec,
    routes: spec.routes,
    models: spec.models,
    schemas: spec.schemas,
    hasJwtAuth: spec.hasJwtAuth,
    securitySchemes: spec.securitySchemes,
    info: spec.info,
    servers: spec.servers,
  };

  writeFileSync(join(outputDir, 'package.json'), engine.render('package-json', templateData));
  writeFileSync(join(outputDir, 'tsconfig.json'), engine.render('tsconfig-json', templateData));
  writeFileSync(join(outputDir, '.env.example'), engine.render('env-example', templateData));
  writeFileSync(join(outputDir, '.gitignore'), engine.render('gitignore', templateData));
  writeFileSync(join(outputDir, 'src', 'index.ts'), engine.render('src/index', templateData));
  writeFileSync(join(outputDir, 'src', 'config', 'index.ts'), engine.render('src/config/index', templateData));

  if (config.authType === 'jwt') {
    writeFileSync(join(outputDir, 'src', 'middleware', 'auth.ts'), engine.render('src/middleware/auth', templateData));
  }

  writeFileSync(join(outputDir, 'src', 'middleware', 'rate-limit.ts'), engine.render('src/middleware/rate-limit', templateData));
  writeFileSync(join(outputDir, 'src', 'plugins', 'swagger.ts'), engine.render('src/plugins/swagger', templateData));
  writeFileSync(join(outputDir, 'src', 'plugins', 'cors.ts'), engine.render('src/plugins/cors', templateData));

  for (const route of spec.routes) {
    const routeFile = `src/routes/${route.tag.toLowerCase().replace(/\s+/g, '-')}.ts`;
    const existing = existsSync(join(outputDir, routeFile))
      ? readFileSync(join(outputDir, routeFile), 'utf-8')
      : '';
    writeFileSync(
      join(outputDir, routeFile),
      engine.render('src/routes/route', { ...templateData, route, existing }),
    );
  }

  if (config.database === 'prisma') {
    writeFileSync(join(outputDir, 'prisma', 'schema.prisma'), engine.render('prisma/schema', templateData));
  }

  if (config.includeDocker) {
    writeFileSync(join(outputDir, 'Dockerfile'), engine.render('docker/Dockerfile', templateData));
    writeFileSync(join(outputDir, 'docker-compose.yml'), engine.render('docker/docker-compose', templateData));
    writeFileSync(join(outputDir, 'docker', '.dockerignore'), engine.render('docker/dockerignore', templateData));
  }

  if (config.includeCicd) {
    mkdirSync(join(outputDir, '.github', 'workflows'), { recursive: true });
    writeFileSync(join(outputDir, '.github', 'workflows', 'ci.yml'), engine.render('github/ci', templateData));
  }

  writeFileSync(join(outputDir, 'README.md'), engine.render('readme', templateData));

  if (!skipInstall) {
    logger.info('Installing dependencies...');
    execSync('npm install', { cwd: outputDir, stdio: 'inherit' });
  }
}
