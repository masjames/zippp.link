import { createServer, request } from "node:http";
import { startLocalFinanceServer } from "../../../../scripts/local-finance-server.mjs";

process.env.NODE_ENV = "development";
process.env.ZIPPP_LOCAL_FINANCE = "1";
const backend = await startLocalFinanceServer({ filename: ":memory:", port: 0 });
const upstream = new URL(backend.url);
const modes = new Set(["online", "offline", "drop-write-response"]);
let mode = "offline";
let firstWrite;
const results = [];

const proxy = createServer((incoming, response) => {
  if (incoming.method === "POST" && incoming.url?.startsWith("/__fixture/")) {
    const selected = incoming.url.slice("/__fixture/".length);
    if (!modes.has(selected)) { response.writeHead(400).end(); return; }
    mode = selected;
    response.writeHead(204).end();
    return;
  }
  if (incoming.method === "GET" && incoming.url === "/__fixture/results") {
    response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(results));
    return;
  }
  if (!["/api/local-finance", "/api/local-finance/session", "/api/local-finance/statement"].includes(incoming.url)) {
    response.writeHead(404).end();
    return;
  }
  if (mode === "offline") { response.destroy(); return; }

  const isWrite = incoming.method === "POST" && incoming.url === "/api/local-finance";
  const dropResponse = isWrite && mode === "drop-write-response";
  const forwarded = request(new URL(incoming.url, upstream), {
    method: incoming.method, headers: { ...incoming.headers, host: upstream.host },
  }, (received) => {
    if (!isWrite || received.statusCode !== 200) {
      response.writeHead(received.statusCode, received.headers);
      received.pipe(response);
      return;
    }
    const chunks = [];
    received.on("data", (chunk) => chunks.push(chunk));
    received.on("end", () => {
      const body = Buffer.concat(chunks);
      const snapshot = JSON.parse(body);
      if (snapshot.entityId) {
        const key = incoming.headers["idempotency-key"];
        firstWrite ??= key;
        results.push({
          dropped: dropResponse, sameKeyAsFirst: key === firstWrite,
          revision: snapshot.revision, replayed: snapshot.replayed,
          balance: snapshot.state.accounts.find((account) => account.id === "daily")?.balance,
          matchingExpenses: snapshot.state.transactions.filter((row) => row.title === "Retry QA").length,
        });
      }
      if (dropResponse) { response.destroy(); return; }
      response.writeHead(received.statusCode, received.headers).end(body);
    });
  });
  forwarded.on("error", () => response.destroy());
  incoming.pipe(forwarded);
});

await new Promise((resolve, reject) => {
  proxy.once("error", reject);
  proxy.listen(45318, "127.0.0.1", resolve);
});
console.log("Maestro fixture proxy listening on loopback port 45318");
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, async () => {
  proxy.closeAllConnections();
  proxy.close();
  await backend.close();
});
