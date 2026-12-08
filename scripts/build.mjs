import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = name => readFile(path.join(root, name), 'utf8');
const mime = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg':'image/svg+xml', '.json':'application/json',
  '.ico':'image/x-icon', '.txt':'text/plain; charset=utf-8'
};
const files = {};
async function include(dir) {
  for (const entry of await readdir(path.join(root,'dist/client',dir), {withFileTypes:true})) {
    const key = path.posix.join(dir,entry.name);
    if (entry.isDirectory()) await include(key);
    else if (mime[path.extname(key)]) {
      const bytes = await readFile(path.join(root, 'dist/client', key));
      const etag = '"'+createHash('sha256').update(bytes).digest('hex').slice(0,20)+'"';
      files['/'+key] = [mime[path.extname(key)], etag, bytes.toString('base64')];
    }
  }
}
await include('');
const seedText = await source('src/seed.json');
const backend = (await source('src/worker.js'))
  .replace(/import seed from ['"]\.\/seed\.json['"];?/, () => 'const seed = '+JSON.stringify(JSON.parse(seedText))+';')
  .replace('export const getContent', 'const getContent')
  .replace('export default', 'const api =');
function assetLookup() {
  return 'const assetTable = '+JSON.stringify(files)+';';
}
const shell = await source('src/shell.js');
await mkdir(path.join(root,'dist/server'),{recursive:true});
await writeFile(path.join(root,'dist/server/index.js'), [
  'const backend = (()=>{', backend,'return {api,getContent};})();',
  assetLookup(), shell
].join('\n'));
console.log('Built website with '+Object.keys(files).length+' embedded assets.');
