import Handlebars from 'handlebars';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const TEMPLATES_DIR = resolve(__dirname, '../templates');

export class TemplateEngine {
  private templates: Map<string, Handlebars.TemplateDelegate> = new Map();

  constructor(private templatesDir: string = TEMPLATES_DIR) {
    this.registerHelpers();
  }

  private registerHelpers() {
    Handlebars.registerHelper('eq', (a: unknown, b: unknown) => a === b);
    Handlebars.registerHelper('neq', (a: unknown, b: unknown) => a !== b);
    Handlebars.registerHelper('and', (...args: unknown[]) => args.slice(0, -1).every(Boolean));
    Handlebars.registerHelper('or', (...args: unknown[]) => args.slice(0, -1).some(Boolean));
    Handlebars.registerHelper('includes', (arr: unknown[], item: unknown) => arr?.includes(item));
    Handlebars.registerHelper('lowercase', (str: string) => str.toLowerCase());
    Handlebars.registerHelper('uppercase', (str: string) => str.toUpperCase());
    Handlebars.registerHelper('capitalize', (str: string) => str.charAt(0).toUpperCase() + str.slice(1));
    Handlebars.registerHelper('camelCase', (str: string) => {
      return str.replace(/[-_](.)/g, (_, c) => c.toUpperCase());
    });
    Handlebars.registerHelper('kebabCase', (str: string) => {
      return str.replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '');
    });
    Handlebars.registerHelper('snakeCase', (str: string) => {
      return str.replace(/([A-Z])/g, '_$1').toLowerCase().replace(/^_/, '');
    });
    Handlebars.registerHelper('pascalCase', (str: string) => {
      return str.charAt(0).toUpperCase() + str.slice(1).replace(/[-_](.)/g, (_, c) => c.toUpperCase());
    });
    Handlebars.registerHelper('json', (obj: unknown) => JSON.stringify(obj, null, 2));
    Handlebars.registerHelper('indent', (text: string, spaces: number) => {
      const indent = ' '.repeat(spaces);
      return text.split('\n').map((line) => indent + line).join('\n');
    });
    Handlebars.registerHelper('pluralize', (str: string) => {
      if (str.endsWith('s')) return str;
      if (str.endsWith('y')) return str.slice(0, -1) + 'ies';
      return str + 's';
    });
    Handlebars.registerHelper('singularize', (str: string) => {
      if (str.endsWith('ies')) return str.slice(0, -3) + 'y';
      if (str.endsWith('s')) return str.slice(0, -1);
      return str;
    });
  }

  private loadTemplate(name: string): Handlebars.TemplateDelegate {
    if (this.templates.has(name)) {
      return this.templates.get(name)!;
    }

    const templatePath = join(this.templatesDir, `${name}.hbs`);
    if (!existsSync(templatePath)) {
      throw new Error(`Template not found: ${name} at ${templatePath}`);
    }

    const source = readFileSync(templatePath, 'utf-8');
    const template = Handlebars.compile(source);
    this.templates.set(name, template);
    return template;
  }

  render(name: string, data: Record<string, unknown>): string {
    const template = this.loadTemplate(name);
    return template(data);
  }

  renderString(templateStr: string, data: Record<string, unknown>): string {
    const template = Handlebars.compile(templateStr);
    return template(data);
  }
}
