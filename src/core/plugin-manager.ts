import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { logger } from './logger.js';

export type HookName =
  | 'beforeGenerate'
  | 'afterGenerate'
  | 'beforeRouteGeneration'
  | 'afterRouteGeneration'
  | 'beforeMiddlewareGeneration'
  | 'afterMiddlewareGeneration'
  | 'beforeDockerGeneration'
  | 'afterDockerGeneration'
  | 'beforePrismaGeneration'
  | 'afterPrismaGeneration';

export interface PluginContext {
  spec: unknown;
  config: unknown;
  outputDir?: string;
  [key: string]: unknown;
}

export interface SpecForgePlugin {
  name: string;
  version?: string;
  hooks: Partial<Record<HookName, (ctx: PluginContext) => Promise<void> | void>>;
}

export class PluginManager {
  private plugins: SpecForgePlugin[] = [];

  async load(pluginPath: string): Promise<void> {
    const resolvedPath = resolve(pluginPath);
    if (!existsSync(resolvedPath)) {
      logger.warn(`Plugin not found: ${resolvedPath}`);
      return;
    }

    try {
      const pluginModule = await import(resolvedPath);
      const plugin: SpecForgePlugin = pluginModule.default || pluginModule;

      if (!plugin.name || !plugin.hooks) {
        throw new Error(`Invalid plugin: must export name and hooks`);
      }

      this.plugins.push(plugin);
      logger.success(`Loaded plugin: ${plugin.name}${plugin.version ? ` v${plugin.version}` : ''}`);
    } catch (err) {
      logger.error(`Failed to load plugin ${pluginPath}: ${(err as Error).message}`);
    }
  }

  async runHook(hook: HookName, ctx: PluginContext): Promise<void> {
    for (const plugin of this.plugins) {
      const hookFn = plugin.hooks[hook];
      if (hookFn) {
        logger.debug(`Running hook ${hook} for plugin ${plugin.name}`);
        await hookFn(ctx);
      }
    }
  }

  getPlugins(): SpecForgePlugin[] {
    return [...this.plugins];
  }
}
