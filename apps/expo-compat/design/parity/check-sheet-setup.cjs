// Verify the exported Expo Web wizard without real OAuth or Google resources.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const palette = require('../../src/design/brand-v3.colors.json').semantics;

async function main() {
  assert.ok(process.argv[2], 'Usage: node check-sheet-setup.cjs <Expo web export>');
  const root = path.resolve(process.argv[2]);
  const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css' };
  const server = createServer(async (request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const relative = pathname === '/rn' ? 'index.html' : pathname === '/rn/sheet' ? 'sheet.html' : pathname.replace(/^\/rn\//, '');
    const file = path.resolve(root, relative);
    if ((!pathname.startsWith('/rn/') && pathname !== '/rn') || !file.startsWith(root + path.sep)) { response.writeHead(404).end(); return; }
    try {
      const body = await readFile(file);
      response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(body);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({ locale: 'en-US', viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const calls = [];
    let workspace = null;
    let signedIn = true;
    await page.route(/^https?:/, async route => {
      const { origin: from, pathname } = new URL(route.request().url());
      if (from !== origin) return route.abort();
      if (pathname === '/api/auth/session') return route.fulfill({ json: { signedIn, userId: signedIn ? 'fixture-user' : null } });
      if (pathname === '/api/cashflow/legacy-summary') return route.fulfill({ json: { ok: true, summary: {
        partial: false, todayTotals: [{ currency: 'IDR', minor: '42000' }], weekTotals: [], latest: [],
      } } });
      if (pathname === '/api/sheets/workspace') return workspace
        ? route.fulfill({ json: { ok: true, workspace } })
        : route.fulfill({ status: 404, json: { ok: false } });
      if (pathname !== '/api/sheets/connect') return route.continue();
      const body = route.request().postDataJSON();
      calls.push(body);
      if (body.mode === 'find') return route.fulfill({ json: { ok: true, none: true } });
      if (body.sheetName === 'Duplicate fixture') return route.fulfill({ status: 409, json: { ok: false, duplicateName: true } });
      if (body.sheetName === 'Uncertain fixture') return route.fulfill({ status: 503, json: { ok: false, code: 'SHEET_CREATE_UNCONFIRMED' } });
      workspace = { spreadsheet_id: 'fixture-sheet', spreadsheet_title: `[zippp] ${body.sheetName}`, sheet_tab: 'Expense', template_id: body.templateId };
      return route.fulfill({ json: { ok: true, created: true, workspace } });
    });
    await page.goto(`${origin}/rn/sheet`);
    const button = name => page.getByRole('button', { name, exact: true });
    await button('Create a new sheet').click();
    await page.getByRole('radio', { name: /My spending/ }).click();
    await button('Continue').click();
    assert.deepEqual(calls, [{ mode: 'find' }], 'only a user-confirmed submission may create');
    await page.getByRole('textbox').fill('Duplicate fixture');
    await button('Create sheet').click();
    await page.getByText('That name is already used. Pick another.', { exact: true }).waitFor();
    await page.getByRole('textbox').fill('Disposable fixture');
    await button('Create sheet').click();
    await page.getByText('Sheet ready', { exact: true }).waitFor();
    await page.getByText('[zippp] Disposable fixture', { exact: false }).waitFor();
    await page.reload();
    await page.getByText('Sheet connected', { exact: true }).waitFor();
    await button('Create a new sheet').click();
    await button('Continue').click();
    await page.getByRole('textbox', { name: 'Sheet name' }).fill('Uncertain fixture');
    await button('Create sheet').click();
    await page.getByRole('alert').filter({ hasText: /couldn’t confirm whether the sheet was created/ }).waitFor();
    assert.equal(await button('Create sheet').count(), 0, 'an uncertain result is not an invitation to resubmit');
    assert.deepEqual(calls, [
      { mode: 'find' },
      { mode: 'create', templateId: 'personal-expense', sheetName: 'Duplicate fixture' },
      { mode: 'create', templateId: 'personal-expense', sheetName: 'Disposable fixture' },
      { mode: 'create', templateId: 'personal-expense', sheetName: 'Uncertain fixture' },
    ]);
    const rgb = role => `rgb(${palette[role].value.slice(1).match(/../g).map(v => parseInt(v, 16)).join(', ')})`;
    const brand = page.getByText('zippp.', { exact: true });
    const assertBrand = async (width) => {
      await brand.waitFor();
      const computed = await brand.evaluate(node => {
        const backgrounds = [];
        for (let current = node; current; current = current.parentElement) backgrounds.push(getComputedStyle(current).backgroundColor);
        return { backgrounds, color: getComputedStyle(node).color, width: document.documentElement.scrollWidth };
      });
      assert.ok(computed.backgrounds.includes(rgb('background')), 'Brand v3 canvas');
      assert.equal(computed.color, rgb('textPrimary'));
      assert.equal(computed.width, width);
    };
    for (const [width, height] of [[360, 715], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.goto(`${origin}/rn`);
      await page.getByText('[zippp] Disposable fixture', { exact: true }).waitFor();
      await assertBrand(width);
      if (process.argv[3]) await page.screenshot({ path: path.join(process.argv[3], `home-${width}.png`) });
      await page.goto(`${origin}/rn/sheet`);
      await page.getByText('Sheet connected', { exact: true }).waitFor();
      await assertBrand(width);
      if (process.argv[3]) await page.screenshot({ path: path.join(process.argv[3], `sheet-${width}.png`) });
    }
    signedIn = false;
    await page.reload();
    const signIn = page.getByRole('link', { name: /sign in with google/i });
    await signIn.waitFor();
    assert.equal(await signIn.evaluate(node => getComputedStyle(node).backgroundColor), rgb('actionBackground'));
    assert.deepEqual(errors, []);
    console.log('Connected Expo Web: Brand v3 Home + Sheet at 360/390 px, branded sign-in, create, duplicate recovery, connected reload and uncertain-outcome UI passed (mock API).');
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
