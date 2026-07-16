import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const sourceFiles = [
  'src/pages/cyberdeck.astro',
  'src/pages/evolution.astro',
];

function filesBelow(root) {
  if (!existsSync(root)) return [];
  const result = [];
  for (const entry of readdirSync(root)) {
    const path = join(root, entry);
    if (statSync(path).isDirectory()) result.push(...filesBelow(path));
    else result.push(path);
  }
  return result;
}

const files = [...sourceFiles, ...filesBelow('dist')];
const forbidden = [
  /AUTH_TOKEN\s*=\s*['"][A-Fa-f0-9]{32,}['"]/, 
  /CYBERDECK_AUTH_TOKEN\s*=\s*['"][^'"]+['"]/, 
];

for (const file of files) {
  const content = readFileSync(file, 'utf8');
  for (const pattern of forbidden) {
    if (pattern.test(content)) {
      throw new Error(`${file} contains an embedded Cyberdeck credential`);
    }
  }
}

for (const file of sourceFiles) {
  const content = readFileSync(file, 'utf8');
  if (!/sessionStorage\.getItem\(['"]cyberdeck-auth-token['"]\)/.test(content)) {
    throw new Error(`${file} must retrieve the credential from session-only storage`);
  }
  if (!/prompt\(/.test(content)) {
    throw new Error(`${file} must prompt the authorized operator when no session token exists`);
  }
}

console.log(`Cyberdeck credential check passed for ${files.length} files.`);
