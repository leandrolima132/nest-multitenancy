import * as fs from 'node:fs';
import * as path from 'node:path';
import * as Handlebars from 'handlebars';

const TEMPLATE_DIR = __dirname;
const cache = new Map<string, HandlebarsTemplateDelegate>();

function compile(name: string): HandlebarsTemplateDelegate {
  const cached = cache.get(name);
  if (cached) return cached;

  const file = path.join(TEMPLATE_DIR, `${name}.hbs`);
  const source = fs.readFileSync(file, 'utf-8');
  const tpl = Handlebars.compile(source, { noEscape: false });
  cache.set(name, tpl);
  return tpl;
}

export function renderTemplate(
  name: string,
  data: Record<string, unknown>,
  options: { subject?: string; wrapInLayout?: boolean } = {},
): string {
  const body = compile(name)(data);
  if (options.wrapInLayout === false) return body;

  const layout = compile('layout');
  return layout({ subject: options.subject ?? '', body });
}

/**
 * Versão texto plano simples para clientes que não renderizam HTML.
 */
export function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}
