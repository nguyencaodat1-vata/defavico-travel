import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { parseArgs } from 'node:util';
import { createLocalEnv, previewOwner } from './local-runtime.mjs';

// Build from source on startup so npm run dev works on a newly cloned project.
await import('./build.mjs');
const { default: worker } = await import('../dist/server/index.js');
const { values } = parseArgs({
  options: { host: { type: 'string' }, port: { type: 'string' }, guest: { type: 'boolean' }, strictPort: { type: 'boolean' } },
});
const port = Number(values.port || process.env.PORT || 5173);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid preview port');
const host = values.host || '0.0.0.0';
const env = createLocalEnv({ dataDir: process.env.DEFAVICO_PREVIEW_DATA_DIR });
const pending = new Set();
const context = {
  waitUntil(work) {
    const task = Promise.resolve(work);
    pending.add(task);
    task.catch(error => console.error('Local background operation failed:', error.message))
      .finally(() => pending.delete(task));
  },
};
const server = createServer(async (incoming, outgoing) => {
  try {
    const headers = new Headers();
    for (let i = 0; i < incoming.rawHeaders.length; i += 2) headers.append(incoming.rawHeaders[i], incoming.rawHeaders[i+1]);
    // A caller cannot select a preview identity by setting request headers.
    for (const key of [...headers.keys()]) if (key.startsWith('oai-authenticated-')) headers.delete(key);
    if (!values.guest) {
      headers.set('oai-authenticated-user-id', 'local-preview-owner');
      headers.set('oai-authenticated-user-email', previewOwner);
    }
    const protocol = incoming.socket.encrypted || headers.get('x-forwarded-proto')?.split(',')[0].trim() === 'https' ? 'https' : 'http';
    const base = protocol + '://' + (headers.get('host') || 'localhost');
    const url = new URL(incoming.url, base);
    const init = { method: incoming.method, headers };
    if (!['GET','HEAD'].includes(incoming.method)) {
      init.body = Readable.toWeb(incoming);
      init.duplex = 'half';
    }
    const response = await worker.fetch(new Request(url, init), env, context);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (!response.body || incoming.method === 'HEAD') outgoing.end();
    else await pipeline(Readable.fromWeb(response.body), outgoing);
  } catch (error) {
    if (outgoing.destroyed) return;
    console.error('Local preview request failed:', error.message);
    if (!outgoing.headersSent) outgoing.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    outgoing.end('Không thể tải trang xem trước.');
  }
});

server.listen(port, host, () => {
  console.log('Defavico local preview http://' + host + ':' + server.address().port + (values.guest ? ' (guest)' : ' (local test admin)'));
});
function stop() {
  server.close(async () => {
    await Promise.allSettled(pending);
    env.close();
  });
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
