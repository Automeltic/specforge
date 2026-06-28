import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { logger } from './logger.js';

export interface OpenApiSpec {
  openapi: string;
  info: {
    title: string;
    description?: string;
    version: string;
  };
  servers?: Array<{ url: string; description?: string }>;
  paths: Record<string, PathItem>;
  components?: {
    schemas?: Record<string, SchemaObject>;
    securitySchemes?: Record<string, SecurityScheme>;
  };
  security?: Array<Record<string, string[]>>;
}

export interface PathItem {
  get?: OperationObject;
  post?: OperationObject;
  put?: OperationObject;
  patch?: OperationObject;
  delete?: OperationObject;
  options?: OperationObject;
  head?: OperationObject;
  parameters?: ParameterObject[];
}

export interface OperationObject {
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: string[];
  parameters?: ParameterObject[];
  requestBody?: RequestBodyObject;
  responses: Record<string, ResponseObject>;
  security?: Array<Record<string, string[]>>;
  deprecated?: boolean;
}

export interface ParameterObject {
  name: string;
  in: 'query' | 'path' | 'header' | 'cookie';
  required?: boolean;
  description?: string;
  schema: SchemaObject;
}

export interface RequestBodyObject {
  description?: string;
  required?: boolean;
  content: Record<string, MediaTypeObject>;
}

export interface MediaTypeObject {
  schema: SchemaObject;
}

export interface ResponseObject {
  description: string;
  content?: Record<string, MediaTypeObject>;
}

export interface SchemaObject {
  type?: string;
  properties?: Record<string, SchemaObject>;
  required?: string[];
  items?: SchemaObject;
  format?: string;
  description?: string;
  enum?: string[];
  additionalProperties?: boolean | SchemaObject;
  oneOf?: SchemaObject[];
  anyOf?: SchemaObject[];
  allOf?: SchemaObject[];
  $ref?: string;
  nullable?: boolean;
  readOnly?: boolean;
  writeOnly?: boolean;
  example?: unknown;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}

export interface SecurityScheme {
  type: 'http' | 'apiKey' | 'oauth2' | 'openIdConnect';
  scheme?: string;
  bearerFormat?: string;
  name?: string;
  in?: 'query' | 'header' | 'cookie';
  flows?: unknown;
  openIdConnectUrl?: string;
}

export interface ParsedRoute {
  method: string;
  path: string;
  operation: OperationObject;
  parameters: ParameterObject[];
  hasAuth: boolean;
  tag: string;
}

export interface ParsedSpec {
  openapi: string;
  info: { title: string; description: string; version: string };
  servers: Array<{ url: string; description?: string }>;
  routes: ParsedRoute[];
  schemas: Record<string, SchemaObject>;
  securitySchemes: Record<string, SecurityScheme>;
  hasJwtAuth: boolean;
  models: ModelDefinition[];
}

export interface ModelDefinition {
  name: string;
  fields: ModelField[];
}

export interface ModelField {
  name: string;
  type: string;
  prismaType: string;
  isRequired: boolean;
  isUnique: boolean;
  isId: boolean;
  isArray: boolean;
  relation?: string;
  relationField?: string;
}

function resolveRef(ref: string, spec: OpenApiSpec): SchemaObject {
  const parts = ref.replace('#/', '').split('/');
  let current: unknown = spec;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return {};
    }
  }
  return current as SchemaObject;
}

function resolveSchema(schema: SchemaObject, spec: OpenApiSpec): SchemaObject {
  if (schema.$ref) return resolveRef(schema.$ref, spec);
  if (schema.oneOf) return schema.oneOf[0] || schema;
  if (schema.allOf) {
    const merged: SchemaObject = {};
    for (const s of schema.allOf) {
      const resolved = resolveSchema(s, spec);
      Object.assign(merged, resolved);
    }
    return merged;
  }
  return schema;
}

function schemaToPrismaType(schema: SchemaObject, spec: OpenApiSpec): string {
  const resolved = resolveSchema(schema, spec);
  switch (resolved.type) {
    case 'string':
      if (resolved.format === 'date-time' || resolved.format === 'date') return 'DateTime';
      if (resolved.format === 'email') return 'String';
      if (resolved.format === 'uuid') return 'String';
      if (resolved.enum) return 'String';
      return 'String';
    case 'integer':
    case 'number':
      return 'Int';
    case 'boolean':
      return 'Boolean';
    case 'array':
      return 'Json';
    case 'object':
      return 'Json';
    default:
      if (resolved.$ref) return schemaToPrismaType(resolved, spec);
      return 'String';
  }
}

function schemaToTsType(schema: SchemaObject, spec: OpenApiSpec): string {
  const resolved = resolveSchema(schema, spec);
  if (resolved.nullable) return `${schemaToTsType({ ...schema, nullable: false }, spec)} | null`;
  switch (resolved.type) {
    case 'string': return 'string';
    case 'integer':
    case 'number': return 'number';
    case 'boolean': return 'boolean';
    case 'array': return `${schemaToTsType(resolved.items || {}, spec)}[]`;
    case 'object': return 'Record<string, unknown>';
    default:
      if (resolved.$ref) {
        const name = resolved.$ref.split('/').pop() || 'unknown';
        return name;
      }
      return 'unknown';
  }
}

export function parseOpenApiSpec(spec: OpenApiSpec): ParsedSpec {
  if (!spec.openapi || !spec.openapi.startsWith('3.')) {
    throw new Error('Only OpenAPI 3.x specifications are supported');
  }

  if (!spec.paths || Object.keys(spec.paths).length === 0) {
    throw new Error('Specification must contain at least one path');
  }

  const routes: ParsedRoute[] = [];
  const methods = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head'] as const;

  for (const [path, pathItem] of Object.entries(spec.paths)) {
    for (const method of methods) {
      const operation = pathItem[method];
      if (!operation) continue;

      const pathParams = pathItem.parameters || [];
      const opParams = operation.parameters || [];
      const allParams = [...pathParams, ...opParams];

      const hasAuth = checkAuth(operation, spec);

      routes.push({
        method: method.toUpperCase(),
        path: normalizePath(path),
        operation,
        parameters: allParams,
        hasAuth,
        tag: (operation.tags && operation.tags[0]) || 'default',
      });
    }
  }

  const schemas = spec.components?.schemas || {};
  const securitySchemes = spec.components?.securitySchemes || {};

  const hasJwtAuth = Object.values(securitySchemes).some(
    (s) => s.type === 'http' && s.scheme === 'bearer',
  );

  const models = buildModels(schemas, spec);

  return {
    openapi: spec.openapi,
    info: {
      title: spec.info.title,
      description: spec.info.description || '',
      version: spec.info.version,
    },
    servers: spec.servers || [{ url: 'http://localhost:3000' }],
    routes,
    schemas,
    securitySchemes,
    hasJwtAuth,
    models,
  };
}

function checkAuth(operation: OperationObject, spec: OpenApiSpec): boolean {
  if (operation.security) {
    return operation.security.some((sec) => {
      return Object.keys(sec).some((key) => {
        const scheme = spec.components?.securitySchemes?.[key];
        return scheme?.type === 'http' && scheme?.scheme === 'bearer';
      });
    });
  }
  if (spec.security) {
    return spec.security.some((sec) => {
      return Object.keys(sec).some((key) => {
        const scheme = spec.components?.securitySchemes?.[key];
        return scheme?.type === 'http' && scheme?.scheme === 'bearer';
      });
    });
  }
  return false;
}

function normalizePath(path: string): string {
  return path.replace(/\{(\w+)\}/g, ':$1');
}

function buildModels(
  schemas: Record<string, SchemaObject>,
  spec: OpenApiSpec,
): ModelDefinition[] {
  const models: ModelDefinition[] = [];

  for (const [name, schema] of Object.entries(schemas)) {
    if (schema.type !== 'object' && !schema.properties) continue;
    if (name === 'Error' || name === 'ErrorResponse') continue;

    const fields: ModelField[] = [];
    const props = schema.properties || {};
    const required = schema.required || [];

    for (const [propName, propSchema] of Object.entries(props)) {
      const resolved = resolveSchema(propSchema, spec);
      const isRequired = required.includes(propName);
      const prismaType = schemaToPrismaType(resolved, spec);

      let isId = propName === 'id';
      let isUnique = propName === 'email' || propName.endsWith('Id') === false;

      let relation: string | undefined;
      let relationField: string | undefined;

      if (propName.endsWith('Id') && propName !== 'id') {
        const relatedModel = propName.replace('Id', '');
        const relatedName = relatedModel.charAt(0).toUpperCase() + relatedModel.slice(1);
        if (schemas[relatedName] || schemas[relatedName + 's']) {
          relation = relatedName;
          relationField = propName;
        }
      }

      fields.push({
        name: propName,
        type: schemaToTsType(resolved, spec),
        prismaType,
        isRequired,
        isUnique: isUnique && prismaType !== 'Json',
        isId,
        isArray: resolved.type === 'array',
        relation,
        relationField,
      });
    }

    models.push({ name, fields });
  }

  return models;
}
