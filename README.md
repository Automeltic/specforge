# SpecForge

> Generate production-ready RESTful APIs from OpenAPI specs in seconds.

SpecForge is a modern Node.js CLI tool that transforms a single OpenAPI 3.x specification into a fully-functional, secure, and production-ready RESTful API. It eliminates the repetitive boilerplate of building APIs from scratch by auto-generating route handlers, input validation, JWT authentication, rate-limiting, and a live Swagger UI, while also wiring in Docker Compose scripts for instant, zero-downtime deployments.

## Features

- **OpenAPI 3.x Parsing** - Accept YAML or JSON specs, validate against OpenAPI schema
- **Route Handler Generation** - Create Fastify route files for every path/operation
- **Input Validation** - Request body and query parameter validation via JSON Schema
- **JWT Authentication** - Parse Authorization header, verify token, attach user to request
- **Swagger UI** - Auto-generated interactive API docs at `/docs`
- **Rate Limiting** - Per-route or global configurable rate limits
- **CORS & Security Headers** - Enable CORS, CSP, X-Frame-Options, etc.
- **Docker Compose** - Generate docker-compose.yml with Node service + PostgreSQL
- **Prisma ORM** - Generate Prisma schema from OpenAPI component schemas
- **Plugin Architecture** - Hook-based system for custom middleware, database adapters, CI/CD
- **CI/CD Templates** - Generate GitHub Actions workflows
- **Health Checks** - `/health` endpoint returning DB status, uptime
- **Interactive Init** - Step-by-step prompts for project name, DB, auth, etc.
- **Live Reload** - Watch spec file and regenerate on change

## Installation

```bash
npm install -g specforge
```

## Quick Start

```bash
# 1. Initialize a new project
specforge init -o my-api

# 2. Generate API from your OpenAPI spec
specforge generate ./api.yaml -o ./my-api

# 3. Start the generated API
cd my-api
npm run dev
```

## Commands

### `specforge init`

Initialize a new SpecForge project with interactive prompts.

```bash
specforge init -o ./my-api
```

Prompts for:
- Project name
- Path to OpenAPI spec file
- Target framework (Fastify or Express)
- Database ORM (Prisma + PostgreSQL or None)
- Authentication type (JWT or None)
- Rate limit configuration
- Docker Compose inclusion
- CI/CD pipeline templates

### `specforge generate`

Generate API from an OpenAPI specification.

```bash
specforge generate ./api.yaml -o ./generated-api
```

Options:
- `-o, --output <dir>` - Output directory (default: `./generated-api`)
- `-c, --config <path>` - Path to specforge config file
- `-w, --watch` - Watch spec file for changes and regenerate
- `--skip-install` - Skip npm install after generation

### `specforge plugin`

Manage SpecForge plugins.

```bash
specforge plugin list
specforge plugin add my-plugin -p ./path/to/plugin.js
specforge plugin remove my-plugin
```

## Plugin System

SpecForge has a hook-based plugin architecture. Plugins can hook into the generation lifecycle:

```javascript
// my-plugin.js
export default {
  name: 'my-plugin',
  version: '1.0.0',
  hooks: {
    beforeGenerate: async (ctx) => {
      console.log('About to generate!');
    },
    afterGenerate: async (ctx) => {
      console.log('Generation complete!');
    },
    beforeRouteGeneration: async (ctx) => {
      // Modify route data before generation
    },
  },
};
```

Available hooks: `beforeGenerate`, `afterGenerate`, `beforeRouteGeneration`, `afterRouteGeneration`, `beforeMiddlewareGeneration`, `afterMiddlewareGeneration`, `beforeDockerGeneration`, `afterDockerGeneration`, `beforePrismaGeneration`, `afterPrismaGeneration`.

## Generated Project Structure

```
my-api/
├── src/
│   ├── index.ts              # Fastify server entry point
│   ├── config/
│   │   └── index.ts          # Environment configuration
│   ├── middleware/
│   │   ├── auth.ts           # JWT authentication middleware
│   │   └── rate-limit.ts     # Rate limiting middleware
│   ├── plugins/
│   │   ├── swagger.ts        # Swagger UI plugin
│   │   └── cors.ts           # CORS plugin
│   └── routes/
│       └── *.ts              # Generated route handlers
├── prisma/
│   └── schema.prisma         # Prisma database schema
├── docker/
│   └── .dockerignore
├── .github/
│   └── workflows/
│       └── ci.yml            # GitHub Actions CI
├── Dockerfile                # Multi-stage Docker build
├── docker-compose.yml        # Docker Compose setup
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

## Example OpenAPI Spec

```yaml
openapi: "3.0.3"
info:
  title: Blog API
  description: A simple blog API
  version: "1.0.0"
servers:
  - url: http://localhost:3000
paths:
  /posts:
    get:
      summary: List all posts
      tags: [Posts]
      responses:
        "200":
          description: List of posts
  /auth/login:
    post:
      summary: Login
      tags: [Auth]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                email:
                  type: string
                password:
                  type: string
      responses:
        "200":
          description: Login successful
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
security:
  - bearerAuth: []
```

## Architecture

```
OpenAPI Spec → SpecForge CLI → Code Generator → Generated Project
                  │                    │
                  ▼                    ▼
            Plugin Manager        Template Engine
                  │                    │
                  ▼                    ▼
            User Plugins         Handlebars Templates
```

## Development

```bash
# Clone the repo
git clone https://github.com/specforge/specforge.git
cd specforge

# Install dependencies
npm install

# Build
npm run build

# Run tests
npm test

# Test the CLI locally
npm run dev -- generate ./examples/blog.yaml -o ./test-output
```

## License

MIT
