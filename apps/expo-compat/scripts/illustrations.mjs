// Motion recipes for every illustration on the Approved flow page of
// design/ZIPPP-RN-Parity-warm-v4.pen. `id` is the pen node, `names` are its layers in order.
// Each part gets a short entrance (frames 0..60) and a slow idle loop (60..360). Keep it calm:
// small distances, one moving idea per illustration.

const rise = (at = 0, d = 10, dur = 30) => ({ intro: { at, dur, from: { dy: d, op: 0 } } });
const drop = (at = 0, d = -16, dur = 32) => ({ intro: { at, dur, overshoot: 0.08, from: { dy: d, op: 0 } } });
const fade = (at = 0, dur = 24) => ({ intro: { at, dur, from: { op: 0 } } });
const merge = (...specs) => specs.reduce((a, s) => ({
  ...a, ...s,
  intro: s.intro ? { ...a.intro, ...s.intro, from: { ...a.intro?.from, ...s.intro.from } } : a.intro,
  idle: s.idle ? { ...a.idle, ...s.idle } : a.idle,
}), {});

const bookBob = { idle: { dy: -2 } };
const pencil = merge({ intro: { at: 22, dur: 34, from: { dx: 30, dy: -20, op: 0 } } }, { idle: { dx: -4, dy: 2, cycles: 2 } });
const magnifier = merge({ intro: { at: 14, dur: 34, from: { dx: 26, dy: 10, op: 0 } } }, { idle: { dx: -6, dy: 3, cycles: 1 } });
const writer = merge({ intro: { at: 0, dur: 40, from: { dx: -46, dy: 10, op: 0 } } }, { idle: { dx: -3, dy: 1.5, cycles: 2 } });
const swing = merge({ pivot: { of: "Eyelet" }, intro: { at: 0, dur: 54, overshoot: 0.35, from: { rot: 16, op: 0 } } }, { idle: { rot: 3 } });
const slipOut = merge({ intro: { at: 12, dur: 36, from: { dy: 24, op: 0 } } }, { idle: { dy: -2 } });
const cardOut = merge({ intro: { at: 12, dur: 34, from: { dy: 20, op: 0 } } }, { idle: { dy: -2.5 } });

export const illustrations = [
  {
    id: "QHhGx", slug: "welcome-ledger", screen: "welcome",
    names: ["Table shadow", "Book cover", "Left page", "Right page", "Ribbon", "Handwritten lines"],
    recipe: {
      "Table shadow": merge(fade(0), { idle: { sx: -3 } }),
      "Book cover": merge(rise(0, 12), bookBob),
      "Left page": merge({ pivot: "right", intro: { at: 8, dur: 34, from: { sx: 35, op: 0 } } }, bookBob),
      "Right page": merge({ pivot: "left", intro: { at: 8, dur: 34, from: { sx: 35, op: 0 } } }, bookBob),
      Ribbon: merge({ pivot: "top", intro: { at: 30, dur: 30, overshoot: 0.2, from: { sy: 0, op: 0 } } }, { idle: { rot: 4, dy: -2 } }),
      "Handwritten lines": merge({ pivot: "left", intro: { at: 34, dur: 26, from: { sx: 0, op: 0 } } }, bookBob),
    },
  },
  {
    id: "lojgF", slug: "setup-sheet", screen: "setup",
    names: ["Back sheet", "Middle sheet", "Top sheet", "Grid", "Pencil", "Graphite"],
    recipe: {
      "Back sheet": { intro: { at: 0, dur: 30, from: { dx: -18, dy: 6, rot: -6, op: 0 } } },
      "Middle sheet": { intro: { at: 8, dur: 30, from: { dx: -18, dy: 6, rot: -6, op: 0 } } },
      "Top sheet": { intro: { at: 16, dur: 30, from: { dx: -18, dy: 6, rot: -6, op: 0 } } },
      Grid: { pivot: "left", intro: { at: 30, dur: 28, from: { sx: 0, op: 0 } } },
      Pencil: pencil,
      Graphite: pencil,
    },
  },
  {
    id: "JZGNr", slug: "ready-folder", screen: "ready",
    names: ["Folder back", "Completed sheet", "Check mark", "Folder front", "Folder tab"],
    recipe: {
      "Folder back": rise(0, 8),
      "Completed sheet": merge({ intro: { at: 10, dur: 34, overshoot: 0.1, from: { dy: -34, op: 0 } } }, { idle: { dy: -2 } }),
      "Check mark": merge({ intro: { at: 40, dur: 22, overshoot: 0.25, from: { scale: 0, op: 0 } } }, { idle: { dy: -2 } }),
      "Folder front": rise(0, 8),
      "Folder tab": rise(0, 8),
    },
  },
  {
    id: "SAlIK", slug: "review-magnifier", screen: "review",
    names: ["Paper slip", "Print", "Handle", "Magnifier rim", "Lens", "Reflection"],
    recipe: { "Paper slip": rise(0), Print: fade(10), Handle: magnifier, "Magnifier rim": magnifier, Lens: magnifier, Reflection: magnifier },
  },
  {
    id: "ztfiB", slug: "wellbeing-stones", screen: "wellbeing",
    names: ["Ground", "Base stone", "Middle stone", "Top stone", "Grass blade"],
    recipe: {
      Ground: merge(fade(0), { idle: { sx: 2 } }),
      "Base stone": drop(6, -22),
      "Middle stone": drop(16, -22),
      "Top stone": merge(drop(26, -22), { pivot: "bottom", idle: { rot: 2.5 } }),
      "Grass blade": merge({ pivot: "bottom", intro: { at: 30, dur: 28, from: { sy: 0, op: 0 } } }, { idle: { sy: 5 } }),
    },
  },
  {
    id: "tJyWe", slug: "amount-pencil", screen: "amount",
    names: ["Written stroke", "Pencil body", "Sharpened wood", "Pencil tip", "Paint stripe"],
    recipe: {
      "Written stroke": { pivot: "left", intro: { at: 0, dur: 40, from: { sx: 0, op: 0 } } },
      "Pencil body": writer, "Sharpened wood": writer, "Pencil tip": writer, "Paint stripe": writer,
    },
  },
  {
    id: "v86BCS", slug: "activity-ribbon", screen: "activity",
    names: ["Rolled ledger", "Ledger page", "Entry marks", "Rolled end"],
    recipe: {
      "Rolled ledger": rise(0),
      "Ledger page": { pivot: "top", intro: { at: 8, dur: 36, from: { sy: 0, op: 0 } } },
      "Entry marks": { pivot: "left", intro: { at: 36, dur: 24, from: { sx: 0, op: 0 } } },
      "Rolled end": merge({ intro: { at: 8, dur: 36, from: { dy: -40, op: 0 } } }, { idle: { dy: 1.5 } }),
    },
  },
  {
    id: "cVcQW", slug: "transaction-tag", screen: "transaction",
    names: ["Tag string", "Price tag", "Eyelet", "Mark on tag"],
    recipe: { "Tag string": fade(0), "Price tag": swing, Eyelet: swing, "Mark on tag": swing },
  },
  {
    id: "IIMAO", slug: "income-envelope", screen: "income",
    names: ["Envelope back", "Pay slip", "Slip lines", "Envelope folds", "Front seam"],
    recipe: { "Envelope back": rise(0), "Pay slip": slipOut, "Slip lines": slipOut, "Envelope folds": rise(0), "Front seam": rise(0) },
  },
  {
    id: "oZp4e", slug: "spending-basket", screen: "spending",
    names: ["Basket handle", "Orange", "Market greens", "Woven basket", "Weave"],
    recipe: {
      "Basket handle": rise(0),
      Orange: merge(drop(14, -30), { idle: { dy: -1.5, phase: 0.2 } }),
      "Market greens": merge({ pivot: "bottom", intro: { at: 22, dur: 30, from: { sy: 0, op: 0 } } }, { idle: { rot: 4 } }),
      "Woven basket": rise(0),
      Weave: rise(0),
    },
  },
  {
    id: "AlsCo", slug: "accounts-wallet", screen: "accounts",
    names: ["Rear pocket", "Card", "Wallet body", "Clasp", "Snap"],
    recipe: { "Rear pocket": rise(0), Card: cardOut, "Wallet body": rise(0), Clasp: rise(0), Snap: rise(0) },
  },
  {
    id: "VhjvT", slug: "cashflow-bridge", screen: "cashflow",
    names: ["Water", "Bridge arch", "Bridge supports", "Rail"],
    recipe: {
      Water: merge(fade(0), { idle: { dx: 4 } }),
      "Bridge arch": { intro: { at: 6, dur: 32, from: { sx: 0, op: 0 } } },
      "Bridge supports": { pivot: "bottom", intro: { at: 20, dur: 28, from: { sy: 0, op: 0 } } },
      Rail: { pivot: "left", intro: { at: 34, dur: 24, from: { sx: 0, op: 0 } } },
    },
  },
  {
    id: "Y5H55d", slug: "bill-calendar", screen: "bill",
    names: ["Calendar stand", "Calendar page", "Header strip", "Binding loops", "Calendar cells"],
    recipe: {
      "Calendar stand": rise(0),
      "Calendar page": rise(4),
      "Header strip": rise(4),
      "Binding loops": drop(18, -10),
      "Calendar cells": merge({ pivot: "tl", intro: { at: 28, dur: 26, overshoot: 0.1, from: { scale: 60, op: 0 } } }, { idle: { op: -20 } }),
    },
  },
  {
    id: "Gnbh7", slug: "savings-sprout", screen: "savings",
    names: ["Stem", "Leaves", "Pot", "Rim"],
    recipe: {
      Stem: { pivot: "bottom", intro: { at: 10, dur: 30, from: { sy: 0, op: 0 } } },
      Leaves: merge({ pivot: "bottom", intro: { at: 30, dur: 30, overshoot: 0.15, from: { scale: 0, op: 0 } } }, { idle: { rot: 6 } }),
      Pot: rise(0),
      Rim: rise(0),
    },
  },
  {
    id: "yKKgo", slug: "settings-dials", screen: "settings",
    names: ["Panel", "Tracks", "First slider", "Second slider", "Third slider"],
    recipe: {
      Panel: fade(0),
      Tracks: fade(6),
      "First slider": merge(rise(10, -6), { idle: { dy: 3, phase: 0 } }),
      "Second slider": merge(rise(16, -6), { idle: { dy: -3, phase: 0.33 } }),
      "Third slider": merge(rise(22, -6), { idle: { dy: 2, phase: 0.66 } }),
    },
  },
  {
    id: "Hha5k", slug: "capture-focus", screen: "capture",
    names: ["Receipt", "Receipt lines", "Four focus corners"],
    recipe: {
      Receipt: fade(0),
      "Receipt lines": fade(10),
      "Four focus corners": merge({ intro: { at: 6, dur: 30, from: { scale: 130, op: 0 } } }, { idle: { scale: 6 } }),
    },
  },
  {
    id: "l9nDA2", slug: "receipts-inbox", screen: "receipts",
    names: ["Back of tray", "First slip", "Second slip", "Receipt print", "Tray front"],
    recipe: {
      "Back of tray": rise(0),
      "First slip": merge(drop(10, -14), { idle: { dy: -1.5 } }),
      "Second slip": merge(drop(18, -14), { idle: { dy: -1.5, phase: 0.25 } }),
      "Receipt print": merge(drop(18, -14), { idle: { dy: -1.5, phase: 0.25 } }),
      "Tray front": rise(0),
    },
  },
  {
    id: "GZRkT", slug: "capture-guide", screen: "capture",
    names: ["Guide"],
    recipe: { Guide: merge(fade(0), { idle: { op: -35 } }) },
  },
];
