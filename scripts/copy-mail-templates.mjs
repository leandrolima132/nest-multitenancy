import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const srcDir = join('src', 'shared', 'mail', 'templates');
const distCandidates = [
  join('dist', 'src', 'shared', 'mail', 'templates'),
  join('dist', 'shared', 'mail', 'templates'),
];

const target = distCandidates.find((p) => existsSync(join(p.replace(/templates$/, ''))));
const outDir = target ?? distCandidates[0];

mkdirSync(outDir, { recursive: true });
cpSync(srcDir, outDir, {
  recursive: true,
  filter: (entry) => entry.endsWith('.hbs') || !entry.includes('.'),
});

console.log(`[copy-mail-templates] Copiados *.hbs de ${srcDir} -> ${outDir}`);
