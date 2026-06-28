import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { PluginManager } from '../src/core/plugin-manager.js';
import { writeFileSync, unlinkSync, mkdtempSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

describe('PluginManager', () => {
  let pluginManager: PluginManager;
  let tmpDir: string;

  beforeEach(() => {
    pluginManager = new PluginManager();
    tmpDir = mkdtempSync(join(tmpdir(), 'specforge-test-'));
  });

  it('should start with no plugins', () => {
    expect(pluginManager.getPlugins()).toHaveLength(0);
  });

  it('should load a valid plugin from file', async () => {
    const pluginPath = join(tmpDir, 'test-plugin.js');
    writeFileSync(pluginPath, `
      export default {
        name: 'test-plugin',
        version: '1.0.0',
        hooks: {
          beforeGenerate: async (ctx) => {
            ctx.testRan = true;
          },
        },
      };
    `, 'utf-8');

    await pluginManager.load(pluginPath);
    expect(pluginManager.getPlugins()).toHaveLength(1);
    expect(pluginManager.getPlugins()[0].name).toBe('test-plugin');
  });

  it('should run hooks in order', async () => {
    const pluginPath = join(tmpDir, 'hook-test-plugin.js');
    writeFileSync(pluginPath, `
      export default {
        name: 'hook-test',
        hooks: {
          beforeGenerate: async (ctx) => {
            ctx.order = ctx.order || [];
            ctx.order.push(1);
          },
          afterGenerate: async (ctx) => {
            ctx.order = ctx.order || [];
            ctx.order.push(2);
          },
        },
      };
    `, 'utf-8');

    await pluginManager.load(pluginPath);
    const ctx: any = {};
    await pluginManager.runHook('beforeGenerate', ctx);
    await pluginManager.runHook('afterGenerate', ctx);
    expect(ctx.order).toEqual([1, 2]);
  });

  it('should handle missing plugin file gracefully', async () => {
    await pluginManager.load('/nonexistent/plugin.js');
    expect(pluginManager.getPlugins()).toHaveLength(0);
  });
});
