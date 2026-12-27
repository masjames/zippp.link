/* Payday setting: the day each month money lands. The cycle runs from payday to the day before
 * the next one, and every "left to …" label follows it. Inlined after money-forms.js. */
S.payday = 25; // 1..31, or 32 for the last day of the month
const TODAY = new Date(2026, 11, 1);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayLabel = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const ordinal = (n) => n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");
const paydayName = (p = S.payday) => (p === 32 ? "Last day of each month" : `${ordinal(p)} of each month`);
function paydayIn(y, m, p = S.payday) { const last = new Date(y, m + 1, 0).getDate(); return new Date(y, m, Math.min(p === 32 ? 31 : p, last)); }
function cycleFor(p = S.payday) {
  let start = paydayIn(TODAY.getFullYear(), TODAY.getMonth(), p);
  if (start > TODAY) start = paydayIn(TODAY.getFullYear(), TODAY.getMonth() - 1, p);
  const next = paydayIn(start.getFullYear(), start.getMonth() + 1, p);
  const end = new Date(next.getFullYear(), next.getMonth(), next.getDate() - 1);
  return { start, next, end };
}
function cycleRange() { const c = cycleFor(); return `${dayLabel(c.start)} – ${dayLabel(c.end)}`; }
function cycleDaysInDecember() {
  const c = cycleFor();
  return { a: c.start.getMonth() === 11 ? c.start.getDate() : 1, b: c.end.getMonth() === 11 ? c.end.getDate() : 31 };
}

/* Payday screen */
function paintPayday() {
  const p = S.paydayDraft;
  setText("Payday title", paydayName(p));
  const c = cycleFor(p);
  setText("Cycle dates", `This cycle: ${dayLabel(c.start)} – ${dayLabel(c.end)}`);
  screenEl.querySelectorAll('[data-pencil-name^="Payday "]').forEach((cell) => {
    const key = cell.dataset.pencilName.slice(7);
    if (!/^(\d+|Last)$/.test(key)) return;
    const on = (key === "Last" ? 32 : Number(key)) === p;
    cell.style.transition = "background-color .16s ease";
    cell.style.backgroundColor = on ? "#1F3529" : "#F3EFE8";
    const l = cell.querySelector('[data-pencil-name="Payday label"]');
    if (l) { l.style.color = on ? "#FFFBF7" : "#1F3529"; l.style.fontWeight = on ? "700" : "500"; }
  });
}
ENTER.payday = () => { S.paydayDraft = S.payday; paintPayday(); };
ACTIONS.payday = {
  "prefix:Payday ": (el) => {
    const cell = el.closest('[data-pencil-name^="Payday "]:not([data-pencil-name="Payday label"])');
    const key = cell?.dataset.pencilName.slice(7);
    if (!key || !/^(\d+|Last)$/.test(key)) return;
    S.paydayDraft = key === "Last" ? 32 : Number(key);
    paintPayday(); bump(cell, 1.08);
  },
  "Save payday button": () => {
    S.payday = S.paydayDraft;
    toast(`Payday set to the ${S.payday === 32 ? "last day" : ordinal(S.payday)}. This cycle is ${cycleRange()}.`);
    back();
  },
};
ACTIONS.settings = { ...ACTIONS.settings, "Row Payday": () => go("payday") };

/* Every cycle label follows payday. */
const withCycle = (key, fn) => { const base = ENTER[key]; ENTER[key] = () => { base?.(); fn(); }; };
withCycle("settings", () => { const v = q("Row Payday")?.querySelector('[data-pencil-name="Value"]'); if (v) v.textContent = paydayName(); });
withCycle("home", () => {
  const open = S.bills.filter((b) => !b.paid).length;
  setText("Left words", `left to ${dayLabel(cycleFor().next)}, after ${open} ${open === 1 ? "bill" : "bills"}`);
});
withCycle("cashflow", () => setText("Eyebrow", `LEFT TO ${dayLabel(cycleFor().next).toUpperCase()}`));
withCycle("money", () => { const t = q("Section Left to 25 Dec")?.querySelector('[data-pencil-name="Section title"]'); if (t) t.textContent = `Left to ${dayLabel(cycleFor().next)}`; });
