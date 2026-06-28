import { describe, it, expect } from 'vitest';
import { TemplateEngine } from '../src/core/template-engine.js';
import { resolve } from 'node:path';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('TemplateEngine', () => {
  it('should render a template with data', () => {
    const engine = new TemplateEngine(resolve(__dirname, '../src/templates'));
    const result = engine.render('gitignore', {});
    expect(result).toContain('node_modules');
    expect(result).toContain('dist');
  });

  it('should render env-example template', () => {
    const engine = new TemplateEngine(resolve(__dirname, '../src/templates'));
    const result = engine.render('env-example', {
      projectName: 'test-api',
      rateLimit: { max: 100, timeWindow: '1 minute' },
    });
    expect(result).toContain('test-api');
    expect(result).toContain('JWT_SECRET');
    expect(result).toContain('DATABASE_URL');
  });

  it('should render package-json template', () => {
    const engine = new TemplateEngine(resolve(__dirname, '../src/templates'));
    const result = engine.render('package-json', {
      projectName: 'test-api',
      spec: { info: { title: 'Test API' } },
    });
    expect(result).toContain('test-api');
    expect(result).toContain('fastify');
  });

  it('should render string templates', () => {
    const engine = new TemplateEngine(resolve(__dirname, '../src/templates'));
    const result = engine.renderString('Hello {{name}}', { name: 'World' });
    expect(result).toBe('Hello World');
  });

  it('should throw on missing template', () => {
    const engine = new TemplateEngine(resolve(__dirname, '../src/templates'));
    expect(() => engine.render('nonexistent', {})).toThrow('Template not found');
  });

  it('should register and use helpers', () => {
    const engine = new TemplateEngine(resolve(__dirname, '../src/templates'));
    const result = engine.renderString('{{capitalize name}}', { name: 'hello' });
    expect(result).toBe('Hello');
  });

  it('should pluralize words', () => {
    const engine = new TemplateEngine(resolve(__dirname, '../src/templates'));
    expect(engine.renderString('{{pluralize "post"}}', {})).toBe('posts');
    expect(engine.renderString('{{pluralize "category"}}', {})).toBe('categories');
  });

  it('should singularize words', () => {
    const engine = new TemplateEngine(resolve(__dirname, '../src/templates'));
    expect(engine.renderString('{{singularize "posts"}}', {})).toBe('post');
    expect(engine.renderString('{{singularize "categories"}}', {})).toBe('category');
  });
});
