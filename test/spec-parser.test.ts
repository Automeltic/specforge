import { describe, it, expect } from 'vitest';
import { parseOpenApiSpec } from '../src/core/spec-parser.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import yaml from 'js-yaml';

const blogSpecPath = resolve(__dirname, '../examples/blog.yaml');
const blogSpec = yaml.load(readFileSync(blogSpecPath, 'utf-8')) as any;

describe('parseOpenApiSpec', () => {
  it('should parse a valid OpenAPI 3.x spec', () => {
    const result = parseOpenApiSpec(blogSpec);
    expect(result.openapi).toBe('3.0.3');
    expect(result.info.title).toBe('Blog API');
    expect(result.info.version).toBe('1.0.0');
  });

  it('should extract all routes', () => {
    const result = parseOpenApiSpec(blogSpec);
    expect(result.routes.length).toBeGreaterThan(0);
  });

  it('should detect JWT auth', () => {
    const result = parseOpenApiSpec(blogSpec);
    expect(result.hasJwtAuth).toBe(true);
  });

  it('should mark protected routes', () => {
    const result = parseOpenApiSpec(blogSpec);
    const protectedRoutes = result.routes.filter((r) => r.hasAuth);
    expect(protectedRoutes.length).toBeGreaterThan(0);
  });

  it('should extract schemas', () => {
    const result = parseOpenApiSpec(blogSpec);
    expect(result.schemas.User).toBeDefined();
    expect(result.schemas.Post).toBeDefined();
  });

  it('should build models from schemas', () => {
    const result = parseOpenApiSpec(blogSpec);
    const userModel = result.models.find((m) => m.name === 'User');
    expect(userModel).toBeDefined();
    expect(userModel!.fields.length).toBeGreaterThan(0);
  });

  it('should throw on non-OpenAPI 3.x spec', () => {
    expect(() =>
      parseOpenApiSpec({ swagger: '2.0', info: { title: 'test', version: '1.0' }, paths: {} } as any),
    ).toThrow('Only OpenAPI 3.x');
  });

  it('should throw on empty paths', () => {
    expect(() =>
      parseOpenApiSpec({ openapi: '3.0.3', info: { title: 'test', version: '1.0' }, paths: {} } as any),
    ).toThrow('at least one path');
  });

  it('should normalize path parameters', () => {
    const result = parseOpenApiSpec(blogSpec);
    const userRoute = result.routes.find((r) => r.path.includes(':id'));
    expect(userRoute).toBeDefined();
    expect(userRoute!.path).toContain(':id');
  });

  it('should extract security schemes', () => {
    const result = parseOpenApiSpec(blogSpec);
    expect(result.securitySchemes.bearerAuth).toBeDefined();
    expect(result.securitySchemes.bearerAuth.type).toBe('http');
    expect(result.securitySchemes.bearerAuth.scheme).toBe('bearer');
  });
});
