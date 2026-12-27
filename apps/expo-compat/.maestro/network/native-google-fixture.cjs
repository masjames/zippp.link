// Loopback-only fake browser consent, never talks to Google.
const { createServer } = require('node:http');
const { createHash, randomBytes } = require('node:crypto');
let pending;
let approved = false;
let credential = false;
const state = { starts: 0, authorizations: 0, redeems: 0, identityChecks: 0, signouts: 0, lists: 0, attaches: 0, issued: 0, appends: 0, duplicates: 0, summaries: 0, disconnects: 0 };
// Synthetic Sheet rows for the connected ledger flow (--ledger). Never real data.
const rows = [];
const issuedIds = new Set();
const localDate = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const testTitle = 'Synthetic Google workbook';
let attached = !process.argv.includes('--attach');
const deviceId = 'synthetic-native-device';
const fixtureBearer = 'synthetic-native-google-session';
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const json = (status, value) => res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(value));
  const html = body => res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">${body}`);
  if (url.pathname === '/results') return json(200, state);
  if (url.pathname === '/api/auth/native/start' && pending && url.searchParams.get('ticket') === pending.ticket) {
    state.starts++;
    return html('<h1>Synthetic browser sign-in</h1><a href="/test-approve">Approve test sign-in</a>');
  }
  if (url.pathname === '/test-approve' && pending && state.starts === 1) {
    approved = true;
    state.authorizations++;
    return html('<a href="zippp-expo-compat:///native-account?check=oauth">Return to ZIPPP</a>');
  }
  if (req.method === 'POST' && ['/api/auth/native/begin', '/api/auth/native/redeem'].includes(url.pathname)) {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    let input;
    try { input = JSON.parse(raw); } catch { return json(400, { ok: false }); }
    if (url.pathname.endsWith('/begin')) {
      if (typeof input?.challenge !== 'string' || !/^[a-f0-9]{64}$/.test(input.challenge) || 'verifier' in input) return json(400, { ok: false });
      pending = { challenge: input.challenge, ticket: randomBytes(32).toString('hex') };
      return json(201, { ok: true, ticket: pending.ticket });
    }
    if (!pending || input?.ticket !== pending.ticket || typeof input.verifier !== 'string' ||
      createHash('sha256').update(input.verifier).digest('hex') !== pending.challenge || credential) return json(410, { ok: false });
    if (!approved) return json(202, { ok: false });
    state.redeems++;
    credential = true;
    return json(200, { ok: true, token: fixtureBearer, expires_at: Math.floor(Date.now() / 1000) + 600, device: { id: deviceId } });
  }
  if (credential && req.headers.authorization === `Bearer ${fixtureBearer}`) {
    if (url.pathname === '/api/auth/mobile/me') {
      state.identityChecks++;
      return json(200, { ok: true, device_id: deviceId, workspace: attached ? { ready: true, spreadsheet_title: testTitle } : null });
    }
    if (url.pathname === '/api/sheets/native-existing' && req.method === 'GET' && !attached) {
      state.lists++;
      return json(200, { ok: true, candidates: [{ id: 'fixture-owned-id', name: testTitle }] });
    }
    if (url.pathname === '/api/sheets/native-existing' && req.method === 'POST' && !attached) {
      let raw = ''; for await (const chunk of req) raw += chunk;
      const body = JSON.parse(raw);
      if (body.spreadsheetId !== 'fixture-owned-id') return json(404, { ok: false });
      state.attaches++;
      attached = true;
      return json(200, { ok: true, workspaceTitle: testTitle });
    }
    if (url.pathname === '/api/cashflow/legacy-summary' && attached) {
      state.summaries++;
      const today = localDate();
      const total = rows.filter(r => r.date === today).reduce((s, r) => s + r.total, 0);
      const totals = rows.length ? [{ currency: 'IDR', minor: String(total) }] : [];
      return json(200, { ok: true, summary: { today, weekStart: today, partial: false, todayTotals: totals, weekTotals: totals,
        latest: rows.slice().reverse().slice(0, 5).map(r => ({ receiptId: r.scanId, occurredOn: r.date, amount: { currency: 'IDR', minor: String(r.total) } })) },
        freshness: { lastSyncedAt: new Date().toISOString(), stale: false, source: 'sheet' } });
    }
    if (url.pathname === '/api/scan/manual' && req.method === 'POST') {
      state.issued++;
      const id = `00000000-0000-4000-8000-${String(state.issued).padStart(12, '0')}`;
      issuedIds.add(id);
      return json(200, { ok: true, scanId: id });
    }
    if (url.pathname === '/api/sheets/append' && req.method === 'POST') {
      let raw = ''; for await (const chunk of req) raw += chunk;
      const body = JSON.parse(raw);
      if (!attached) return json(400, { ok: false, code: 'NO_WORKSPACE' });
      if (!issuedIds.has(body.scanId)) return json(400, { ok: false, code: 'SCAN_NOT_ISSUED' });
      if (rows.some(r => r.scanId === body.scanId)) { state.duplicates++; return json(200, { ok: true, duplicate: true, rows_written: 0, scanId: body.scanId }); }
      state.appends++;
      rows.push({ scanId: body.scanId, date: body.receipt.date, total: body.receipt.total });
      return json(200, { ok: true, rows_written: 1, scanId: body.scanId });
    }
    if (url.pathname === '/api/sheets/disconnect' && req.method === 'POST') {
      state.disconnects++;
      attached = false;
      return json(200, { ok: true, disconnected: true });
    }
    if (url.pathname === '/api/auth/logout') {
      state.signouts++;
      credential = false;
      pending = null;
      return json(200, { ok: true });
    }
  }
  return json(401, { ok: false });
}).listen(4320, '127.0.0.1');
