// Minimal Node HTTP host for the same Next-compatible handler. Does not load dotenv,
// Next startup hooks or any external-service modules. Synthetic fixtures only.
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

export async function startLocalFinanceServer({ filename = '.data/local-finance/fixtures.sqlite', port = 4318 } = {}) {
  const { createLocalFinanceService, localBodyLimit } = await import('../src/lib/local-finance/service.ts');
  const service = createLocalFinanceService(filename);
  const server = createServer(async (req, res) => {
    try {
      const chunks = [];
      const limit = localBodyLimit(req.url?.split('?')[0]);
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > limit) { res.writeHead(413, { 'Content-Type': 'application/json' }).end('{"code":"BODY_TOO_LARGE"}'); return; }
        chunks.push(chunk);
      }
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) if (value) headers.set(key, Array.isArray(value) ? value.join(', ') : value);
      const response = await service.handle(new Request(`http://${req.headers.host}${req.url}`, {
        method: req.method, headers,
        ...(req.method !== 'GET' && req.method !== 'HEAD' ? { body: Buffer.concat(chunks) } : {}),
      }));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch { res.writeHead(500).end(); }
  });
  server.requestTimeout = 10_000;
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  return { server, url: `http://127.0.0.1:${server.address().port}/api/local-finance`,
    close: () => new Promise((resolve, reject) => server.close((error) => { service.close(); error ? reject(error) : resolve(); })) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.env.NODE_ENV !== 'development' || process.env.ZIPPP_LOCAL_FINANCE !== '1') throw new Error('Use npm run local:api');
  const running = await startLocalFinanceServer();
  console.log(`Synthetic local finance API: ${running.url}`);
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { await running.close(); process.exit(0); });
}
