/* Money forms for the prototype: edit transaction, record income, add/edit bills, add to or take
 * out of savings, edit the savings goal, and the Activity date range. Inlined by
 * scripts/build-prototype.mjs after wallets-and-motion.js (reuses S.form, paintForm, fitAmount). */

S.tx = { name: "Coffee, Warung Bu Sri", cat: "Food", amount: 38000, when: "29 Nov, 13:05", wallet: "GoPay", row: 214, note: "coffee before the call" };
S.bills = [
  { name: "Electricity", amount: 450000, due: "Dec 2", repeat: "Monthly", from: "BCA", paid: false },
  { name: "Internet", amount: 350000, due: "Dec 5", repeat: "Monthly", from: "BCA", paid: false },
];
S.billAt = 0;
S.saved = 1500000;
S.goal = { name: "Bali, Mar 2027", target: 5000000, date: "Mar 2027" };
S.range = "this cycle";
S.shownSaved = null;

const unpaid = () => S.bills.filter((b) => !b.paid).reduce((a, b) => a + b.amount, 0);
const leftToSpend = () => walletTotal() - unpaid();
const field = (name, value) => { const v = q(name)?.querySelector('[data-pencil-name="Value"]'); if (v) v.textContent = value; };
const wallet = (name) => S.walletList.find((w) => w.name === name);
const nextWallet = (name) => S.wallets[(S.wallets.indexOf(name) + 1) % S.wallets.length] || name;

/* Destructive actions ask for a second tap instead of a dialog. */
function twoTap(labelName, armedText, normalText, run) {
  const label = q(labelName);
  if (!S.form.armed) {
    S.form.armed = true;
    if (label) { label.textContent = armedText; bump(label, 1.06); }
    clearTimeout(S.form.disarm);
    S.form.disarm = setTimeout(() => { if (S.form) S.form.armed = false; if (label) label.textContent = normalText; }, 2600);
    return;
  }
  run();
}
function hideLeft(frameName) { const n = q(frameName); if (n) n.style.visibility = "hidden"; }

/* ---------- transaction ---------- */
function pickTransaction(row) {
  const t = (n) => row.querySelector(`[data-pencil-name="${n}"]`)?.textContent.trim() || "";
  const day = row.closest('[data-pencil-name="Day group"]')?.textContent.includes("YESTERDAY") ? "30 Nov" : "1 Dec";
  S.tx = { ...S.tx, name: t("Name"), amount: Number(t("Amount").replace(/\D/g, "")), when: `${day}, ${t("Time")}` };
  go("transaction");
}
ENTER.transaction = () => {
  setText("Amount", fmt(S.tx.amount)); setText("Merchant", S.tx.name); setText("When", S.tx.when);
  setText("Wallet", S.tx.wallet); field("Field Category", S.tx.cat); field("Field Paid from", S.tx.wallet);
  field("Field In your Sheet", `Transactions, row ${S.tx.row}`); field("Field Note", S.tx.note);
};
FORM_DEF.edittx = {
  open() { S.form = { kind: "tx", name: S.tx.name, type: S.tx.cat, balance: S.tx.amount, wallet: S.tx.wallet, promptLabel: "What was it for?" }; go("edittx"); },
  paint() { setText("Details text", `${S.tx.when} · ${S.form.wallet}`); },
  detail() { S.form.wallet = nextWallet(S.form.wallet); FORM_DEF.edittx.paint(); bump(q("Details row"), 1.02); },
  save() {
    const f = S.form;
    if (!f.balance) return toast("Type how much first");
    Object.assign(S.tx, { name: f.name, cat: f.type, amount: f.balance, wallet: f.wallet });
    S.form = null; toast(`Saved. Row ${S.tx.row} re-written in your Sheet.`); back();
  },
  left() { twoTap("Remove label", "Tap again to delete", "Delete", () => { S.form = null; toast("Deleted from your Sheet."); go("activity", { reset: true }); }); },
};

/* ---------- income ---------- */
FORM_DEF.income = {
  open() { S.form = { kind: "income", name: "", placeholder: "Where it came from", promptLabel: "Where did it come from?", type: "Salary", balance: 0, into: S.wallets[0] }; go("income"); },
  paint() { setText("Details text", `Today · into ${S.form.into}`); },
  detail() { S.form.into = nextWallet(S.form.into); FORM_DEF.income.paint(); bump(q("Details row"), 1.02); },
  save() {
    const f = S.form;
    if (!f.balance) return toast("Type how much came in");
    const w = wallet(f.into); if (w) w.balance += f.balance;
    S.form = null; toast(`Income saved. ${fmt(f.balance)} added to ${f.into}.`); back();
  },
};

/* ---------- bills ---------- */
FORM_DEF.editbill = {
  open(index) {
    const b = index === null ? { name: "", amount: 0, due: "Dec 25", repeat: "Monthly", from: S.wallets[0] } : S.bills[index];
    S.form = { kind: "bill", index, name: b.name, placeholder: "Bill name, like Water", promptLabel: "Bill name", type: b.repeat, balance: b.amount, due: b.due, from: b.from };
    go("editbill");
  },
  paint() {
    setText("Details text", `Due ${S.form.due} · from ${S.form.from}`);
    if (S.form.index === null) { setText("Eyebrow", "ADD A BILL"); setText("Save label", "Add bill"); hideLeft("Delete bill"); }
  },
  detail() {
    const due = prompt("Due date, like Dec 12", S.form.due);
    if (due && due.trim()) S.form.due = due.trim().slice(0, 12);
    else S.form.from = nextWallet(S.form.from);
    FORM_DEF.editbill.paint();
  },
  save() {
    const f = S.form;
    if (!f.name) { toast("Give the bill a name"); return renameWallet(); }
    if (!f.balance) return toast("Type the bill amount");
    const bill = { name: f.name, amount: f.balance, due: f.due, repeat: f.type, from: f.from, paid: false };
    if (f.index === null) { S.bills.push(bill); toast("Bill added."); }
    else { S.bills[f.index] = { ...S.bills[f.index], ...bill, paid: S.bills[f.index].paid }; toast("Bill saved."); }
    S.form = null; back();
  },
  left() {
    twoTap("Remove label", "Tap again to delete", "Delete bill", () => {
      const [gone] = S.bills.splice(S.form.index, 1);
      S.form = null; S.billAt = 0; toast(`${gone.name} deleted.`); go("cashflow", { reset: true });
    });
  },
};
ENTER.bill = () => {
  const b = S.bills[S.billAt] || S.bills[0];
  if (!b) return;
  setText("Eyebrow", b.due.toUpperCase()); setText("State", b.paid ? "paid" : "upcoming");
  setText("Amount", fmt(b.amount)); setText("Name", b.name);
  field("Field Paid from", b.from); field("Field Repeats", b.repeat.toLowerCase()); field("Field Category", "Bills");
  setText("Action label", b.paid ? "Paid" : "Mark paid");
};
ENTER.cashflow = () => {
  setText("Value", fmt(leftToSpend())); setText("Bills", `${fmt(unpaid())} in bills`);
  const rows = [...screenEl.querySelectorAll('[data-pencil-name^="Bill "]')];
  const first = rows[0];
  if (!first) return;
  const parent = first.parentElement, divider = first.nextElementSibling?.dataset.pencilName === "Divider" ? first.nextElementSibling : null;
  const anchor = q("Air");
  [...parent.children].filter((c) => /^(Bill |Divider$)/.test(c.dataset.pencilName || "")).forEach((c) => c.remove());
  S.bills.forEach((b, i) => {
    const row = first.cloneNode(true);
    row.dataset.pencilName = "Bill " + b.name; row.dataset.billIndex = i; row.dataset.act = "";
    row.querySelector('[data-pencil-name="Name"]').textContent = b.name;
    row.querySelector('[data-pencil-name="Day"]').textContent = b.paid ? `${b.due} · paid` : b.due;
    row.querySelector('[data-pencil-name="Amount"]').textContent = fmt(b.amount);
    row.style.opacity = b.paid ? "0.55" : "";
    parent.insertBefore(row, anchor);
    if (divider) parent.insertBefore(divider.cloneNode(true), anchor);
  });
};
const baseHomeEnter = ENTER.home;
ENTER.home = () => {
  baseHomeEnter?.();
  setText("Left value", fmt(leftToSpend()));
  const open = S.bills.filter((b) => !b.paid).length;
  setText("Left words", `left to 25 Dec, after ${open} ${open === 1 ? "bill" : "bills"}`);
  ["Block Electricity", "Block Internet"].forEach((name, i) => {
    const row = q(name), b = S.bills[i];
    if (!row) return;
    if (!b) { row.style.display = "none"; return; }
    row.dataset.billIndex = i;
    row.querySelector('[data-pencil-name="Name"]').textContent = b.name;
    row.querySelector('[data-pencil-name="Day"]').textContent = b.paid ? `${b.due} · paid` : b.due;
    row.querySelector('[data-pencil-name="Amount"]').textContent = fmt(b.amount);
  });
};

/* ---------- savings ---------- */
ENTER.savings = () => {
  setText("Goal", S.goal.name);
  const amount = q("Amount");
  const from = S.shownSaved ?? S.saved;
  if (from !== S.saved) countTo(amount, from, S.saved); else if (amount) amount.textContent = fmt(S.saved);
  S.shownSaved = S.saved;
  setText("Goal label", `${fmt(Math.min(S.saved, S.goal.target))} of ${fmt(S.goal.target)}`);
  const fillEl = q("Fill"), track = q("Track");
  if (fillEl && track) {
    const pct = Math.max(0, Math.min(1, S.saved / S.goal.target));
    fillEl.style.transition = reduceMotion ? "none" : "width .6s cubic-bezier(.2,.8,.2,1)";
    requestAnimationFrame(() => { fillEl.style.width = (track.clientWidth * pct).toFixed(1) + "px"; });
    fillEl.style.width = (track.clientWidth * pct).toFixed(1) + "px";
  }
};
FORM_DEF.addsave = {
  open(out = false) { S.form = { kind: "save", name: S.goal.name, fixedName: "Change the goal from the Savings screen", type: S.wallets[0], balance: 0, out }; go("addsave"); },
  paint() {
    const f = S.form;
    setText("Label", f.out ? `TAKE OUT TO ${f.type.toUpperCase()}` : `MOVE FROM ${f.type.toUpperCase()}`);
    setText("Remove label", f.out ? "Add instead" : "Take out instead");
    setText("Save label", f.out ? "Take out" : "Add to savings");
    setText("Note", f.out ? `You have ${fmt(S.saved)} saved. Taking out makes it spendable again.` : "Moved money leaves what you can spend. It is not spent.");
  },
  chip() { FORM_DEF.addsave.paint(); },
  left() { S.form.out = !S.form.out; FORM_DEF.addsave.paint(); bump(q("Label"), 1.04); },
  save() {
    const f = S.form, w = wallet(f.type);
    if (!f.balance) return toast("Type an amount first");
    if (f.out && f.balance > S.saved) return toast(`You only have ${fmt(S.saved)} saved`);
    if (f.out) { S.saved -= f.balance; if (w) w.balance += f.balance; toast(`Took ${fmt(f.balance)} out to ${f.type}.`); }
    else { S.saved += f.balance; if (w) w.balance -= f.balance; toast(`Moved ${fmt(f.balance)} to savings.`); }
    S.form = null; back();
  },
};
FORM_DEF.editgoal = {
  open() { S.form = { kind: "goal", name: S.goal.name, placeholder: "Goal name", promptLabel: "What are you saving for?", balance: S.goal.target, date: S.goal.date }; go("editgoal"); },
  paint() { setText("Details text", `Target date · ${S.form.date}`); setText("Note", `Saved so far: ${fmt(S.saved)}.`); },
  detail() { const d = prompt("Target date, like Mar 2027", S.form.date); if (d && d.trim()) { S.form.date = d.trim().slice(0, 16); FORM_DEF.editgoal.paint(); } },
  save() {
    const f = S.form;
    if (!f.name) { toast("Give the goal a name"); return renameWallet(); }
    if (!f.balance) return toast("Set a target amount");
    S.goal = { name: f.name, target: f.balance, date: f.date };
    S.form = null; toast("Goal saved."); back();
  },
  left() {
    twoTap("Remove label", "Tap again to delete", "Delete goal", () => {
      S.goal = { name: "No goal yet", target: Math.max(S.saved, 1), date: "anytime" };
      S.form = null; toast(`Goal removed. Your ${fmt(S.saved)} stays in savings.`); back();
    });
  },
};

/* ---------- activity date range ---------- */
const PRESETS = { "Today": "today", "7 days": "last 7 days", "30 days": "last 30 days", "This cycle": "this cycle", "This month": "December", "Custom": null };
S.pick = { preset: "This cycle", start: null, end: null };
function paintRange() {
  screenEl.querySelectorAll('[data-pencil-name^="Preset "]').forEach((c) => {
    if (/label|row/i.test(c.dataset.pencilName)) return;
    const on = c.dataset.pencilName === "Preset " + S.pick.preset;
    c.style.transition = "background-color .16s ease";
    c.style.backgroundColor = on ? "#1F3529" : "#E9EDE2";
    const l = c.querySelector('[data-pencil-name="Preset label"]');
    if (l) { l.style.color = on ? "#FFFBF7" : "#464C42"; l.style.fontWeight = on ? "700" : "500"; }
  });
  const custom = S.pick.preset === "Custom";
  const cyc = cycleDaysInDecember();
  const span = { "Today": [1, 1], "7 days": [1, 1], "30 days": [1, 1], "This cycle": [cyc.a, cyc.b], "This month": [1, 31] }[S.pick.preset] || [1, 1];
  const a = custom ? S.pick.start : span[0], b = custom ? (S.pick.end || S.pick.start) : span[1];
  screenEl.querySelectorAll('[data-pencil-name^="Day "]').forEach((cell) => {
    const d = Number(cell.dataset.pencilName.slice(4));
    if (!d) return;
    const inRange = a && d >= a && d <= b, edge = inRange && (d === a || d === b);
    cell.style.backgroundColor = inRange && !edge ? "#E9EDE2" : "transparent";
    const dot = cell.querySelector('[data-pencil-name="Day dot"]'), label = cell.querySelector('[data-pencil-name="Day label"]');
    if (dot) dot.style.backgroundColor = edge ? "#1F3529" : "transparent";
    if (label) { label.style.color = edge ? "#FFFBF7" : "#1F3529"; label.style.fontWeight = edge || d === 1 ? "700" : "500"; }
  });
  setText("Range caption", custom ? (S.pick.start ? `${S.pick.start}${S.pick.end && S.pick.end !== S.pick.start ? "–" + S.pick.end : ""} Dec` : "Tap a start day, then an end day")
    : { "Today": "1 Dec", "7 days": "25 Nov – 1 Dec", "30 days": "2 Nov – 1 Dec", "This cycle": cycleRange(), "This month": "1 – 31 Dec" }[S.pick.preset]);
}
function pickDay(cell) {
  const d = Number(cell.dataset.pencilName.slice(4));
  if (!d) return;
  if (S.pick.preset !== "Custom" || (S.pick.start && S.pick.end)) { S.pick = { preset: "Custom", start: d, end: null }; }
  else if (!S.pick.start) S.pick.start = d;
  else { S.pick.end = Math.max(d, S.pick.start); S.pick.start = Math.min(d, S.pick.start); }
  paintRange(); bump(cell.querySelector('[data-pencil-name="Day dot"]'), 1.12);
}
function applyRange() {
  const p = S.pick;
  if (p.preset === "Custom" && !p.start) return toast("Pick a start day first");
  S.range = p.preset === "Custom" ? `${p.start}${p.end && p.end !== p.start ? "–" + p.end : ""} Dec` : PRESETS[p.preset];
  back();
}
ENTER.range = paintRange;
const baseActivityEnter = ENTER.activity;
ENTER.activity = () => { baseActivityEnter?.(); setText("Range", S.range); };

/* ---------- wiring ---------- */
FORMS.push("edittx", "income", "editbill", "addsave", "editgoal");
["edittx", "income", "editbill", "addsave", "editgoal"].forEach((k) => { ENTER[k] = paintForm; });
SHEETS.push("edittx", "editbill", "addsave", "editgoal", "range");
const formWiring = (key, extra = {}) => ({
  Description: () => renameWallet(),
  "Details row": () => FORM_DEF[key].detail?.(),
  "Save button": () => FORM_DEF[key].save(),
  ...extra,
});
ACTIONS.edittx = formWiring("edittx", { "Delete transaction": () => FORM_DEF.edittx.left() });
ACTIONS.income = formWiring("income");
ACTIONS.editbill = formWiring("editbill", { "Delete bill": () => FORM_DEF.editbill.left() });
ACTIONS.addsave = formWiring("addsave", { "Withdraw toggle": () => FORM_DEF.addsave.left() });
ACTIONS.editgoal = formWiring("editgoal", { "Delete goal": () => FORM_DEF.editgoal.left() });
ACTIONS.transaction = {
  "text:Delete": () => { toast("Deleted from your Sheet."); go("activity", { reset: true }); },
  Action: () => FORM_DEF.edittx.open(),
};
ACTIONS.activity = { "prefix:Row ": (el) => pickTransaction(el.closest('[data-pencil-name^="Row "]')), "Range button": () => go("range") };
ACTIONS.range = {
  "prefix:Preset ": (el) => { const name = el.closest('[data-pencil-name^="Preset "]:not([data-pencil-name="Preset row"]):not([data-pencil-name="Preset label"])')?.dataset.pencilName.slice(7); if (name) { S.pick = { preset: name, start: null, end: null }; paintRange(); } },
  "prefix:Day ": (el) => { const cell = el.closest('[data-pencil-name^="Day "]:not([data-pencil-name="Day dot"]):not([data-pencil-name="Day label"])'); if (cell) pickDay(cell); },
  "Apply button": () => applyRange(),
  "Cancel button": () => back(),
  Dim: () => back(),
};
ACTIONS.money = { ...ACTIONS.money, "Section Wallets": () => go("accounts"), "Record income button": () => FORM_DEF.income.open() };
ACTIONS.cashflow = { "prefix:Bill ": (el) => { S.billAt = Number(el.closest("[data-bill-index]")?.dataset.billIndex || 0); go("bill"); }, Action: () => FORM_DEF.editbill.open(null) };
ACTIONS.bill = {
  Action: () => { const b = S.bills[S.billAt]; if (!b) return; b.paid = !b.paid; toast(b.paid ? "Marked paid. The balance already reflects it." : "Marked unpaid."); render("bill"); },
  "text:Edit": () => FORM_DEF.editbill.open(S.billAt),
};
ACTIONS.savings = { "Goal button": () => FORM_DEF.editgoal.open(), Action: () => FORM_DEF.addsave.open(false), Left: () => FORM_DEF.addsave.open(true) };
ACTIONS.home = { ...ACTIONS.home, "Block Electricity": (el) => { S.billAt = Number(el.dataset.billIndex || 0); go("bill"); }, "Block Internet": (el) => { S.billAt = Number(el.dataset.billIndex || 1); go("bill"); } };
