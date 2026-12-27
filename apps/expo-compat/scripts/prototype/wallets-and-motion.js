/* Wallet editing + motion polish for the prototype. Inlined by scripts/build-prototype.mjs after
 * the router, so it can extend ACTIONS, ENTER, pressKey and pickChip. No page transitions here:
 * motion is limited to direct feedback (numbers, presses, illustrations you touch). */

/* ---------- motion helpers ---------- */
const ease = (t) => 1 - Math.pow(1 - t, 3);
function tween(ms, fn, done) {
  if (reduceMotion) { fn(1); done?.(); return; }
  const t0 = performance.now();
  let raf = 0, timer = 0;
  const tick = () => {
    clearTimeout(timer); cancelAnimationFrame(raf);
    const p = Math.min(1, (performance.now() - t0) / ms);
    fn(ease(p));
    if (p < 1) { raf = requestAnimationFrame(tick); timer = setTimeout(tick, 34); } else done?.();
  };
  tick();
}
function countTo(el, from, to, ms = 520) {
  if (!el) return;
  tween(ms, (p) => { el.textContent = fmt(Math.round(from + (to - from) * p)); });
}
function bump(el, scale = 1.05) {
  if (!el || reduceMotion) return;
  el.animate([{ transform: `scale(${scale})` }, { transform: "scale(1)" }], { duration: 180, easing: "cubic-bezier(.2,.8,.2,1)" });
}
function flashRow(el) {
  if (!el || reduceMotion) return;
  el.animate([{ backgroundColor: "#F7E5D9" }, { backgroundColor: "rgba(247,229,217,0)" }], { duration: 1100, easing: "ease-out" });
}

const motionCss = document.createElement("style");
motionCss.textContent = `
  [data-pencil-name^="Chip "]{transition:background-color .16s ease, transform .12s ease}
  [data-pencil-name^="Chip "] [data-pencil-name="Chip label"]{transition:color .16s ease}
  [data-pencil-name^="Key "]{border-radius:14px;transition:background-color .18s ease}
  [data-pencil-name^="Key "]:active{background-color:#EFE9E0;transition:none}
  .lottie{touch-action:none}
  .illo-grab{cursor:grab}
  .illo-grab:active{cursor:grabbing}
  @media (prefers-reduced-motion: reduce){[data-pencil-name^="Chip "],[data-pencil-name^="Key "]{transition:none}}
`;
document.head.appendChild(motionCss);

/* ---------- illustrations: tap to replay, drag to stretch, spring back ---------- */
function attachIllustrationGesture(lottieEl) {
  const wrap = lottieEl.parentElement;
  if (!wrap || wrap._gesture) return;
  wrap._gesture = true;
  wrap.classList.add("illo-grab");
  let start = null, x = 0, y = 0, vx = 0, vy = 0, springing = 0;
  const apply = () => { wrap.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${(x * 0.12).toFixed(2)}deg)`; };
  const spring = () => {
    cancelAnimationFrame(springing);
    let last = performance.now(), timer = 0;
    const step = () => {
      clearTimeout(timer); cancelAnimationFrame(springing);
      const now = performance.now();
      let left = Math.min(0.25, (now - last) / 1000); last = now;
      while (left > 0) { // fixed sub-steps keep the spring stable when ticks arrive late
        const dt = Math.min(1 / 120, left); left -= dt;
        vx += (-180 * x - 14 * vx) * dt; vy += (-180 * y - 14 * vy) * dt;
        x += vx * dt; y += vy * dt;
      }
      apply();
      if (Math.abs(x) + Math.abs(y) + Math.abs(vx) + Math.abs(vy) > 0.05) { springing = requestAnimationFrame(step); timer = setTimeout(step, 34); }
      else { x = y = vx = vy = 0; wrap.style.transform = ""; }
    };
    step();
  };
  wrap.addEventListener("pointerdown", (e) => {
    start = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
    try { wrap.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
  });
  wrap.addEventListener("pointermove", (e) => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    start.moved = Math.max(start.moved, Math.hypot(dx, dy));
    if (start.moved < 4 || reduceMotion) return;
    // Rubber band: the further you pull, the harder it resists.
    const band = (d) => Math.sign(d) * 26 * (1 - Math.exp(-Math.abs(d) / 70));
    x = band(dx); y = band(dy); vx = vy = 0; apply();
  });
  const end = (e) => {
    if (!start) return;
    const tap = start.moved < 4 && performance.now() - start.t < 300;
    if (start.moved >= 4) e.stopPropagation(); // a drag is not a swipe-back or a tap on the card
    start = null;
    if (tap) replayIllustration(lottieEl, wrap); else spring();
  };
  wrap.addEventListener("pointerup", end);
  wrap.addEventListener("pointercancel", end);
}
function replayIllustration(el, wrap) {
  const anim = el._anim;
  if (!reduceMotion) wrap.animate([{ transform: "scale(.95)" }, { transform: "scale(1.03)" }, { transform: "scale(1)" }], { duration: 360, easing: "cubic-bezier(.2,.8,.2,1)" });
  if (!anim || reduceMotion) return;
  const { intro, end } = el._segments;
  anim.loop = false;
  anim.playSegments([0, intro], true);
  const onDone = () => { anim.removeEventListener("complete", onDone); anim.loop = true; anim.playSegments([intro, end], true); };
  anim.addEventListener("complete", onDone);
}

/* ---------- wallets ---------- */
const TYPE_OF_TEMPLATE = { "Row BCA": "Bank", "Row GoPay": "E-wallet", "Row Cash": "Cash" };
S.walletList = [
  { name: "BCA", type: "Bank", balance: 2200000 },
  { name: "GoPay", type: "E-wallet", balance: 640000 },
  { name: "Cash", type: "Cash", balance: 0 },
];
S.wallets = S.walletList.map((w) => w.name);
S.form = null;      // { index|null, name, type, balance }
S.flash = null;     // { name, from, to } after a save, to animate the change
S.shownTotal = null;
const walletTotal = () => S.walletList.reduce((a, w) => a + w.balance, 0);
const syncWalletNames = () => { S.wallets = S.walletList.map((w) => w.name); if (!S.wallets.includes(S.wallet)) S.wallet = S.wallets[0] || ""; };

function renderWalletRows() {
  const first = q("Row BCA");
  if (!first) return;
  const parent = first.parentElement;
  const byType = {};
  for (const [name, type] of Object.entries(TYPE_OF_TEMPLATE)) { const n = q(name); if (n) byType[type] = n; }
  const anchor = q("Button margins");
  Object.keys(TYPE_OF_TEMPLATE).forEach((n) => q(n)?.remove());
  S.walletList.forEach((w, i) => {
    const row = byType[w.type].cloneNode(true);
    row.dataset.pencilName = "Row " + w.name;
    row.dataset.walletIndex = i;
    row.dataset.act = "";
    row.querySelector('[data-pencil-name="Name"]').textContent = w.name;
    row.querySelector('[data-pencil-name="Detail"]').textContent = w.type;
    const value = row.querySelector('[data-pencil-name="Value"]');
    const hair = row.querySelector('[data-pencil-name="Hairline"]');
    if (!hair && i < S.walletList.length - 1) {
      const h = byType.Bank.querySelector('[data-pencil-name="Hairline"]');
      if (h) row.appendChild(h.cloneNode(true));
    }
    if (hair && i === S.walletList.length - 1) hair.remove();
    parent.insertBefore(row, anchor);
    if (S.flash && S.flash.name === w.name) { value.textContent = fmt(S.flash.from); countTo(value, S.flash.from, S.flash.to); flashRow(row); }
    else value.textContent = fmt(w.balance);
  });
  S.flash = null;
}
function renderAccounts() {
  const first = q("Wallet BCA");
  if (first) {
    const parent = first.parentElement;
    const divider = first.nextElementSibling;
    const anchor = q("Air");
    [...parent.children].filter((c) => /^(Wallet |Divider)/.test(c.dataset.pencilName || "")).forEach((c) => c.remove());
    S.walletList.forEach((w) => {
      const row = first.cloneNode(true);
      row.dataset.pencilName = "Wallet " + w.name;
      row.querySelector('[data-pencil-name="Name"]').textContent = w.name;
      row.querySelector('[data-pencil-name="Amount"]').textContent = fmt(w.balance);
      parent.insertBefore(row, anchor);
      if (divider) parent.insertBefore(divider.cloneNode(true), anchor);
    });
  }
  const total = q("Amount with illustration")?.querySelector('[data-pencil-name="Value"]');
  if (total) animateTotal(total);
  setText("Words", `across ${S.walletList.length} wallets`);
}
function renderMoney() {
  const sec = q("Section Wallets");
  if (!sec) return;
  sec.querySelector('[data-pencil-name="Section detail"]').textContent = S.walletList.map((w) => w.name).join(", ");
  animateTotal(sec.querySelector('[data-pencil-name="Section amount"]'));
  const big = q("Amount with illustration")?.querySelector('[data-pencil-name="Value"]');
  if (big) animateTotal(big, false);
  setText("Words", `across ${S.walletList.length} wallets`);
}
function animateTotal(el, remember = true) {
  if (!el) return;
  const to = walletTotal(), from = S.shownTotal ?? to;
  if (from !== to) countTo(el, from, to); else el.textContent = fmt(to);
  if (remember) S.shownTotal = to;
}

/* ---------- edit / add form ---------- */
function openWallet(index) {
  const w = index === null ? { name: "", type: "Bank", balance: 0 } : S.walletList[index];
  S.form = { index, name: w.name, type: w.type, balance: w.balance, original: w.balance, armedRemove: false };
  go(index === null ? "addaccount" : "editwallet");
}
/* Big amounts shrink to stay on one line inside the amount card. */
function fitAmount() {
  const el = q("Amount"), box = q("Amount block");
  if (!el || !box) return;
  if (!el.dataset.fs) el.dataset.fs = parseFloat(getComputedStyle(el).fontSize);
  let size = Number(el.dataset.fs);
  el.style.fontSize = size + "px";
  const room = box.clientWidth - 40;
  while (el.scrollWidth > room && size > 36) { size -= 2; el.style.fontSize = size + "px"; }
}
function paintForm() {
  const f = S.form;
  if (!f) return;
  const nameEl = q("Description text");
  if (nameEl) {
    nameEl.textContent = f.name || f.placeholder || "Name, like BCA or OVO";
    nameEl.style.color = f.name ? "" : "#8A9183";
    nameEl.style.fontWeight = f.name ? "" : "500";
  }
  setText("Amount", fmt(f.balance));
  if (f.type) pickChip({ dataset: { pencilName: "Chip " + f.type } });
  FORM_DEF[current]?.paint?.();
  fitAmount();
}
function renameWallet() {
  if (S.form.fixedName) return toast(S.form.fixedName);
  const next = prompt(S.form.promptLabel || (current === "addaccount" ? "Account name" : "Wallet name"), S.form.name);
  if (next === null) return;
  const name = next.trim().slice(0, 24);
  if (!name) return toast("Give it a name first");
  const clash = !S.form.kind && S.walletList.some((w, i) => w.name.toLowerCase() === name.toLowerCase() && i !== S.form.index);
  if (clash) return toast("You already have a wallet with that name");
  S.form.name = name; paintForm(); bump(q("Description text"), 1.03);
}
function saveWallet() {
  const f = S.form;
  if (!f.name) { toast("Give it a name first"); return renameWallet(); }
  if (f.index === null) {
    S.walletList.push({ name: f.name, type: f.type, balance: f.balance });
    S.flash = { name: f.name, from: 0, to: f.balance };
    toast("Account added.");
  } else {
    const w = S.walletList[f.index];
    const changed = w.balance !== f.balance;
    S.flash = { name: f.name, from: w.balance, to: f.balance };
    if (S.wallet === w.name) S.wallet = f.name;
    Object.assign(w, { name: f.name, type: f.type, balance: f.balance });
    toast(changed ? `Balance set to ${fmt(f.balance)}. Adjustment written to your Sheet.` : "Wallet saved.");
  }
  syncWalletNames(); S.form = null; back();
}
function removeWallet() {
  const f = S.form;
  const label = q("Remove label");
  if (!f.armedRemove) {
    f.armedRemove = true;
    if (label) { label.textContent = "Tap again to remove"; bump(label, 1.06); }
    clearTimeout(f.disarm);
    f.disarm = setTimeout(() => { f.armedRemove = false; if (label) label.textContent = "Remove wallet"; }, 2600);
    return;
  }
  const [gone] = S.walletList.splice(f.index, 1);
  syncWalletNames(); S.form = null;
  toast(`${gone.name} removed. Its past rows stay in your Sheet.`);
  back();
}

/* ---------- wiring into the router ---------- */
const FORMS = ["editwallet", "addaccount"];
const FORM_DEF = {}; // other form screens register { paint, save, chip, ... } here
SHEETS.push(...FORMS);
Object.assign(ENTER, {
  wallets: renderWalletRows,
  accounts: renderAccounts,
  money: renderMoney,
  editwallet: paintForm,
  addaccount: paintForm,
});
ACTIONS.wallets = {
  // Inner layers ("Row copy", "Row") share the prefix, so resolve to the wallet row itself.
  "prefix:Row ": (el) => { const row = el.closest("[data-wallet-index]"); if (row) openWallet(Number(row.dataset.walletIndex)); },
  "Add account button": () => openWallet(null),
};
const formActions = {
  Description: () => renameWallet(),
  "Save button": () => saveWallet(),
};
ACTIONS.editwallet = { ...formActions, "Remove wallet": () => removeWallet() };
ACTIONS.addaccount = { ...formActions };
ACTIONS.accounts = { "prefix:Wallet ": (el) => openWallet(S.walletList.findIndex((w) => "Wallet " + w.name === el.dataset.pencilName)) };

const basePressKey = pressKey;
pressKey = function (el) {
  if (FORMS.includes(current)) {
    const k = el.dataset.pencilName.slice(4), f = S.form;
    if (k === "del") f.balance = Math.floor(f.balance / 10);
    else if (k === "000") f.balance = Math.min(999999999999, f.balance * 1000);
    else if (/^\d$/.test(k)) f.balance = Math.min(999999999999, f.balance * 10 + Number(k));
    else return;
    setText("Amount", fmt(f.balance)); fitAmount(); bump(q("Amount"), 1.04);
    return;
  }
  basePressKey(el);
  if (current === "amount") fitAmount();
  if (current === "amount") bump(q("Amount"), 1.04);
  if (current === "what") bump(q("Typed text"), 1.02);
};
const basePickChip = pickChip;
pickChip = function (el) {
  if (FORMS.includes(current)) {
    const keepCat = S.cat;
    basePickChip(el);
    S.form.type = S.cat; S.cat = keepCat;
    FORM_DEF[current]?.chip?.();
    return;
  }
  basePickChip(el);
};
addEventListener("keydown", (e) => {
  if (!FORMS.includes(current) || !S.form) return;
  if (e.key === "Enter") return (FORM_DEF[current]?.save || saveWallet)();
  const f = S.form;
  if (/^\d$/.test(e.key)) f.balance = Math.min(999999999999, f.balance * 10 + Number(e.key));
  else if (e.key === "Backspace") f.balance = Math.floor(f.balance / 10);
  else return;
  setText("Amount", fmt(f.balance)); fitAmount(); bump(q("Amount"), 1.04);
});

/* Illustrations become touchable after every render (the landscape has its own physics). */
const baseMountLottie = mountLottie;
mountLottie = function (view) {
  baseMountLottie(view);
  view.querySelectorAll(".lottie").forEach((el) => { if (el.dataset.lottie !== "home-morning-landscape") attachIllustrationGesture(el); });
};
