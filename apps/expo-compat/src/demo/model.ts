// Screen catalogue, display copy for sample data, and formatting helpers for the one UI.
import { type AppLanguage, copy } from "../copy";
import { BusFront, Coffee, Ellipsis, Fuel, ReceiptText, ShoppingBag, ShoppingBasket, ShoppingCart, Utensils, UtensilsCrossed } from "lucide-react-native";
import { zipppColors, zipppTheme } from "../../tamagui.config";

export type Screen = "welcome" | "setup" | "home" | "money" | "expense" | "receipt" | "inbox" | "receiptReview" | "income" | "activity" | "transaction" | "transaction-date" | "wallet-rename" | "spending" | "spending-period" | "cash-count" | "cash-adjustment-review" | "accounts" | "plans" | "bill" | "goal" | "coaching" | "settings" | "wellbeing" | "spaces" | "join";
/** The 18 design screens (wide-layout sidebar). Spaces and join need a signed-in account and open from Settings or an invite link. */
export const screens: Screen[] = ["welcome", "setup", "home", "money", "expense", "receipt", "inbox", "receiptReview", "income", "activity", "transaction", "spending", "accounts", "plans", "bill", "goal", "coaching", "settings", "wellbeing"];
export const titleKeys: Record<Screen, string> = { welcome: "demo.welcome", setup: "demo.setup", home: "demo.today", money: "demo.money", expense: "demo.expense", receipt: "demo.receipt", inbox: "demo.inbox", receiptReview: "demo.review", income: "demo.income", activity: "demo.activity", transaction: "demo.transaction", "transaction-date": "demo.transactionDate", "wallet-rename": "demo.walletName", spending: "demo.spending", "spending-period": "demo.spendingPeriod", "cash-count": "demo.adjustCashBalance", "cash-adjustment-review": "demo.cashReviewAdjustment", accounts: "demo.accounts", plans: "demo.cashflow", bill: "demo.payment", goal: "demo.goal", coaching: "demo.coaching", settings: "demo.settings", wellbeing: "demo.wellbeing", spaces: "app.space.title", join: "app.space.join.title" };
export const backTargets: Partial<Record<Screen, Screen>> = { setup: "welcome", money: "home", expense: "home", inbox: "receipt", receiptReview: "inbox", income: "home", activity: "home", transaction: "activity", "transaction-date": "transaction", "wallet-rename": "activity", spending: "home", "spending-period": "money", "cash-count": "activity", "cash-adjustment-review": "cash-count", accounts: "home", plans: "home", bill: "plans", goal: "plans", coaching: "settings", settings: "home", wellbeing: "settings", spaces: "settings", join: "home" };
export const expenseCategories = ["Food", "Groceries", "Transport", "Bills", "Shopping", "Other"];
export const expenseCategoryIcons = { Food: Utensils, Groceries: ShoppingBasket, Transport: BusFront, Bills: ReceiptText, Shopping: ShoppingBag, Other: Ellipsis };
export const dataCopy: Record<string, string> = {
  "Everyday account": "demo.everyday",
  "Cash wallet": "demo.wallet",
  "Rainy day": "demo.rainy",
  "Main bank": "demo.mainBank",
  "E-wallet": "demo.eWallet",
  "Savings bank": "demo.savingsBank",
  Groceries: "demo.groceries",
  Coffee: "demo.coffee",
  Salary: "demo.salary",
  Food: "demo.food",
  Income: "demo.incomeCategory",
  Bills: "demo.billsCategory",
  Other: "demo.otherCategory",
  "Corner Market": "demo.cornerMarket",
  "Market receipt": "demo.marketReceipt",
  Internet: "demo.internet",
  "Water bill": "demo.waterBill",
  Rent: "demo.rent",
  "Weekend trip": "demo.weekendTrip",
  "Emergency buffer": "demo.emergencyBuffer",
  Shopping: "demo.shopping",
  Lunch: "demo.lunch",
  Fuel: "demo.fuel",
  Transport: "demo.transport",
  Dinner: "demo.dinner",
  Software: "demo.software",
  "Freelance work": "demo.freelance",
  Today: "demo.today",
  Yesterday: "demo.yesterday",
  "Nov 24": "demo.nov24",
  "Dec 02": "demo.decemberSecond",
  Bank: "demo.bank",
  Wallet: "demo.accountWallet",
  Cash: "demo.cash",
  Savings: "demo.savings",
  transfer: "demo.transfer",
  Transfer: "demo.transfer",
};
export const translateData = (value: string, language: AppLanguage) => dataCopy[value] ? copy(dataCopy[value], language) : value;
export const homeTransactionAppearance = (title: string, category: string) => {
  const label = `${title} ${category}`.toLowerCase();
  const uncategorized = !category.trim() || /^(other|uncategorized)$/i.test(category.trim());
  const tone = uncategorized
    ? { backgroundColor: zipppColors.soft, color: zipppTheme.textSecondary }
    : { backgroundColor: zipppColors.terracottaWash, color: zipppTheme.actionBackground };
  if (label.includes("coffee")) return { Icon: Coffee, ...tone };
  if (label.includes("fuel") || label.includes("transport")) return { Icon: Fuel, ...tone };
  if (label.includes("grocery") || label.includes("shopping")) return { Icon: ShoppingCart, ...tone };
  if (label.includes("food") || label.includes("lunch") || label.includes("dinner")) return { Icon: UtensilsCrossed, ...tone };
  return { Icon: ReceiptText, ...tone };
};
export const money = (value: number, _language: AppLanguage) => `Rp${Math.round(value).toLocaleString("id-ID")}`;
export const formatPeriodRange = (range: { startISO: string; endISO: string }, language: AppLanguage) => {
  const format = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString(language === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
  return copy("demo.spendingPeriodRange", language).replace("{start}", format(range.startISO)).replace("{end}", format(range.endISO));
};
export const dateLabel = (value: string, language: AppLanguage, now = new Date()) => {
  const date = new Date(`${value}T12:00:00`);
  const current = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (date.toDateString() === current.toDateString()) return copy("demo.today", language);
  if (date.toDateString() === yesterday.toDateString()) return copy("demo.yesterday", language);
  return date.toLocaleDateString(language === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short" });
};
export const formatExpenseDate = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
};
export const parseExpenseDate = (value: string) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : "";
};
export const numericValue = (value: string) => Number(value.replace(/[^0-9.-]/g, ""));
