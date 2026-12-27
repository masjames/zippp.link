// State, effects and actions of the one UI. Local, connected and preview modes share this store.
import { type AppLanguage, copy } from "../copy";
import { BackHandler, Platform, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Choice, TextField, Button as UiButton, Tap } from "../ui";
import { type ComponentRef, type ReactNode, type SetStateAction, createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { type DemoAccount, type DemoBill, type DemoState, type DemoTransaction, MAX_CYCLE_DAY, MOCK_DEMO_RECEIPT_AMOUNT, addDemoAccount, addDemoBill, addDemoTransaction, approveDemoReceipt, captureDemoPhoto, contributeToDemoGoal, createDemoState, demoLocalDate, demoTransactionsInPeriod, editDemoBill, editDemoReceipt, editDemoTransaction, isDemoBillDate, isDemoReceiptDate, mockScanDemoReceipt, payDemoBill, resetDemoState, reverseDemoTransaction, saveDemoCheckIn, saveDemoCoachingChoice, saveDemoReceiptDraft, setDemoCycleDay, toggleDemoSetting, transferDemoMoney, updateDemoGoal } from "../demo-api";
import * as ImagePicker from "expo-image-picker";
import { type Screen, backTargets, dateLabel, formatExpenseDate, money, numericValue, parseExpenseDate, translateData } from "./model";
import { styles } from "./styles";
import { uploadReceiptPhoto } from "../connected-account";
import { uploadOnce } from "../upload-once";
import { billReminders } from "../bill-reminders";
import { calculateCashflowForecast } from "../cashflow-forecast";
import { type PeriodKey } from "../spending-period";
import { cancelReminders, remindersSupported, requestReminderPermission, syncReminders } from "../notifications";
import { photoKey } from "../photo-key";
import { useLocalFinance } from "../use-local-finance";
import type { LocalSnapshot } from "../local-finance-client";
import { useLocalSearchParams, useRouter } from "expo-router";

type CashAdjustmentDraft = {
  accountId: string;
  expectedBalance: number;
  countedAmount: string;
  countedBalance: number | null;
  countDate: string;
  stale: boolean;
  error: boolean;
  commandPending: boolean;
  knownAdjustmentIds: string[];
};

function isDateOnly(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = month === 2 ? (leap ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
  return day <= days;
}

export function useDemoController() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [webReady, setWebReady] = useState(false);
  useEffect(() => { if (Platform.OS === "web") setWebReady(true); }, []);
  const [demoLanguage, setDemoLanguage] = useState<AppLanguage>("en");
  // A Space invite link lands on /demo?join=<code>; open the join screen once signed in.
  const params = useLocalSearchParams<{ join?: string | string[] }>();
  const initialJoin = (Array.isArray(params.join) ? params.join[0] : params.join ?? "").trim() || null;
  const [joinCode, setJoinCode] = useState<string | null>(initialJoin);
  const [selectedScreen, setScreen] = useState<Screen>(initialJoin ? "join" : "home");
  const [history, setHistory] = useState<Screen[]>([]);
  // Connected: the signed-in user's own Sheet. Local: synthetic dev fixtures. Neither: in-memory preview.
  const connectedMode = process.env.EXPO_PUBLIC_ZIPPP_CONNECTED === "1";
  const localMode = connectedMode || (__DEV__ && process.env.EXPO_PUBLIC_ZIPPP_LOCAL_API === "1");
  const finance = useLocalFinance(connectedMode ? "connected" : localMode ? "local" : null);
  const localMobile = localMode && (connectedMode || Platform.OS !== "web");
  const needsOnboarding = localMobile && finance.snapshot?.state.settings.onboardingComplete === false;
  const screen = needsOnboarding && selectedScreen !== "setup" && selectedScreen !== "join" ? "welcome" : selectedScreen;
  const screenScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => { screenScroll.current?.scrollTo({ y: 0, animated: false }); }, [screen]);
  const [demoState, setDemoState] = useState<DemoState>(() => createDemoState());
  const [unwired, setUnwired] = useState(false);
  const state = localMode ? finance.snapshot?.state ?? demoState : demoState;
  const language: AppLanguage = localMode ? state.settings.language ?? "en" : demoLanguage;
  const setState = (update: SetStateAction<DemoState>) => {
    if (localMode) { setUnwired(true); return; }
    setDemoState(update);
  };
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(() => demoLocalDate());
  const [expenseDateInput, setExpenseDateInput] = useState(() => formatExpenseDate(demoLocalDate()));
  const [expenseCategory, setExpenseCategory] = useState("Other");
  const [formError, setFormError] = useState(false);
  const [accountFormError, setAccountFormError] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [cameraBlocked, setCameraBlocked] = useState(false);
  const [notificationNotice, setNotificationNotice] = useState<string | null>(null);
  const [accountMessage, setAccountMessage] = useState<string | null>(null);
  const [incomeTitle, setIncomeTitle] = useState("");
  const [incomeAmount, setIncomeAmount] = useState("");
  const [incomeDate, setIncomeDate] = useState(() => demoLocalDate());
  const [accountId, setAccountId] = useState("daily");
  const [accountName, setAccountName] = useState("");
  const [accountBalance, setAccountBalance] = useState("");
  const [accountKind, setAccountKind] = useState<DemoAccount["kind"]>("bank");
  const [showSavings, setShowSavings] = useState(false);
  const [showWeekAmount, setShowWeekAmount] = useState(false);
  const [showBalanceAmount, setShowBalanceAmount] = useState(false);
  const [transferFrom, setTransferFrom] = useState("daily");
  const [transferTo, setTransferTo] = useState("savings");
  const [transferAmount, setTransferAmount] = useState("");
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);
  const [receiptTitle, setReceiptTitle] = useState("Market receipt");
  const [receiptAmount, setReceiptAmount] = useState("72500");
  const [receiptDate, setReceiptDate] = useState("Today");
  const [receiptAccountId, setReceiptAccountId] = useState("daily");
  const [selectedTransactionId, setSelectedTransactionId] = useState<string | null>(null);
  const [transactionVersion, setTransactionVersion] = useState(0);
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [transactionTitle, setTransactionTitle] = useState("");
  const [transactionAmount, setTransactionAmount] = useState("");
  const [transactionCategory, setTransactionCategory] = useState("");
  const [transactionAccountId, setTransactionAccountId] = useState("daily");
  const [activitySearch, setActivitySearch] = useState("");
  const [activityFilter, setActivityFilter] = useState<"all" | "expense" | "income" | "transfer">("all");
  const [spendingPeriod, setSpendingPeriod] = useState<"today" | "week">("today");
  const [selectedPeriodKey, setSelectedPeriodKey] = useState<PeriodKey>("cycle:0");
  const [periodPickerMode, setPeriodPickerMode] = useState<"cycle" | "month">("cycle");
  const [activityPeriodKey, setActivityPeriodKey] = useState<PeriodKey | null>(null);
  const [activityWalletId, setActivityWalletId] = useState<string | null>(null);
  const [walletRenameId, setWalletRenameId] = useState<string | null>(null);
  const [walletRenameExpectedName, setWalletRenameExpectedName] = useState("");
  const [walletRenameDraft, setWalletRenameDraft] = useState("");
  const [walletRenameError, setWalletRenameError] = useState<"invalid" | "save" | null>(null);
  const [transactionDateDraft, setTransactionDateDraft] = useState("");
  const [transactionDateError, setTransactionDateError] = useState<"invalid" | "save" | null>(null);
  const [cashAdjustmentDraft, setCashAdjustmentDraft] = useState<CashAdjustmentDraft | null>(null);
  const [billEdit, setBillEdit] = useState<{ id: string; version: number } | null>(null);
  const [billTitle, setBillTitle] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [billDate, setBillDate] = useState("");
  const [billRecurring, setBillRecurring] = useState(false);
  const [billReminder, setBillReminder] = useState(true);
  const [cycleInput, setCycleInput] = useState("1");
  const [billToPay, setBillToPay] = useState<string | null>(null);
  const [paymentAccountId, setPaymentAccountId] = useState("daily");
  const [showOtherUpcoming, setShowOtherUpcoming] = useState(false);
  useEffect(() => setCycleInput(String(state.settings.cycleDay)), [finance.identity, state.settings.cycleDay]);
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalContribution, setGoalContribution] = useState("");
  const [goalSourceId, setGoalSourceId] = useState("daily");
  const [goalContributionError, setGoalContributionError] = useState(false);
  useEffect(() => {
    if (!localMode) return;
    // Draft form values belong to the selected test identity too.
    const today = demoLocalDate();
    setExpenseTitle(""); setExpenseAmount(""); setIncomeTitle(""); setIncomeAmount("");
    setExpenseDate(today); setExpenseDateInput(formatExpenseDate(today)); setExpenseCategory("Other");
    setIncomeDate(today);
    setReceiptTitle(""); setReceiptAmount(""); setReceiptDate(""); setSelectedReceiptId(null);
    setTransactionTitle(""); setTransactionAmount(""); setSelectedTransactionId(null);
    setTransactionCategory(""); setTransactionVersion(0); setConfirmUndo(false);
    setAccountName(""); setAccountBalance(""); setTransferAmount("");
    setTransferFrom("daily"); setTransferTo("savings"); setShowSavings(false); setAccountKind("bank");
    setBillEdit(null); setBillTitle(""); setBillAmount(""); setBillDate(""); setBillRecurring(false); setBillReminder(true);
    setBillToPay(null); setPaymentAccountId("daily");
    setGoalName(""); setGoalTarget(""); setGoalContribution(""); setGoalSourceId("daily"); setGoalContributionError(false);
    setAccountId("daily"); setReceiptAccountId("daily"); setTransactionAccountId("daily");
    setActivitySearch(""); setActivityFilter("all");
    setShowWeekAmount(false); setShowBalanceAmount(false);
    setSpendingPeriod("today"); setSelectedPeriodKey("cycle:0"); setPeriodPickerMode("cycle"); setActivityPeriodKey(null); setActivityWalletId(null);
    setWalletRenameId(null); setWalletRenameExpectedName(""); setWalletRenameDraft(""); setWalletRenameError(null);
    setTransactionDateDraft(""); setTransactionDateError(null); setCashAdjustmentDraft(null); setPhotoError(false);
  }, [finance.identity, localMode]);
  useEffect(() => {
    if (screen !== "cash-adjustment-review" || finance.failureCode !== "CASH_BALANCE_CHANGED") return;
    setCashAdjustmentDraft((current) => current ? { ...current, stale: true, error: false, commandPending: false } : current);
  }, [finance.failureCode, screen]);
  useEffect(() => {
    if (finance.busy || finance.pending) return;
    setCashAdjustmentDraft((current) => current?.commandPending ? { ...current, commandPending: false } : current);
  }, [finance.busy, finance.pending]);
  // Account choices start on demo ids. A loaded Sheet has its own ids, so fall back to real accounts.
  const accountKey = state.accounts.map((account) => account.id).join("|");
  useEffect(() => {
    const ids = state.accounts.map((account) => account.id);
    if (!ids.length) return;
    const valid = (current: string, fallback = ids[0]) => ids.includes(current) ? current : fallback;
    setAccountId(valid); setReceiptAccountId(valid); setTransactionAccountId(valid); setTransferFrom(valid);
    setTransferTo((current) => valid(current, ids[1] ?? ids[0]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountKey]);
  // Keep the phone's payment reminders in step with the bills (real data only; never for the preview).
  const reminderKey = state.bills.map((bill) => `${bill.id}:${bill.date}:${bill.reminder}:${bill.paid}:${bill.title}:${bill.amount}`).join("|");
  useEffect(() => {
    if (!remindersSupported || !localMode) return;
    if (!state.settings.notifications) { void cancelReminders().catch(() => {}); return; }
    const byId = new Map(state.bills.map((bill) => [bill.id, bill]));
    void syncReminders(billReminders(state.bills), (billId) => {
      const bill = byId.get(billId)!;
      return {
        title: copy("demo.reminderTitle", language).replace("{bill}", translateData(bill.title, language)),
        body: copy("demo.reminderBody", language).replace("{amount}", money(bill.amount, language)).replace("{date}", dateLabel(bill.date, language)),
      };
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reminderKey, state.settings.notifications, language, localMode]);
  const t = (key: string) => copy(key, language);
  const financeRef = useRef(finance);
  financeRef.current = finance;
  const refreshConnected = useCallback(() => { void financeRef.current.run(); }, []);
  const accountKindLabel = (kind: DemoAccount["kind"]) => kind === "wallet" ? t("demo.accountWallet") : t(`demo.${kind}`);
  const go = (next: Screen) => {
    if (next !== screen) {
      setHistory((previous) => [...previous, screen]);
      if (next === "expense" && !expenseTitle && !expenseAmount) {
        const today = demoLocalDate();
        setExpenseDate(today);
        setExpenseDateInput(formatExpenseDate(today));
      }
      if (next === "income" && !incomeTitle && !incomeAmount) setIncomeDate(demoLocalDate());
    }
    setFormError(false);
    setAccountFormError(false);
    setScreen(next);
  };
  const switchTab = (next: Screen) => { setHistory([]); setFormError(false); setAccountFormError(false); if (next === "activity") setActivityWalletId(null); setScreen(next); };
  const backTarget = history.at(-1) ?? backTargets[screen] ?? "home";
  const goBack = () => { setHistory((previous) => previous.slice(0, -1)); setFormError(false); setAccountFormError(false); setScreen(backTarget); };
  const openSampleHome = async () => {
    if (needsOnboarding && !await finance.run({ type: "onboarding.complete" })) return;
    setAccountName("");
    setAccountBalance("");
    switchTab("home");
  };
  const button = (label: string, fn: () => void, secondary = false) => <UiButton key={label} label={label} onPress={fn} variant={secondary ? "secondary" : "primary"} disabled={localMode && (finance.busy || finance.pending)} />;
  const field = (label: string, value: string, change: (next: string) => void, keyboardType: "default" | "numeric" = "default", placeholder?: string, compact = false) => <TextField key={label} label={label} value={value} onChangeText={change} keyboard={keyboardType === "numeric" ? "number" : "text"} placeholder={placeholder} compact={compact} />;
  const row = (title: string, detail: string, onPress?: () => void, key = `${title}-${detail}`) => {
    const content = <><Text style={styles.rowTitle}>{title}</Text><Text style={styles.muted}>{detail}</Text></>;
    return onPress ? <Tap label={title} key={key} onPress={onPress} style={styles.row}>{content}</Tap> : <View key={key} style={styles.row}>{content}</View>;
  };
  const choice = (label: string, selected: boolean, fn: () => void, key = label) => <Choice key={key} label={label} selected={selected} onPress={fn} />;
  const expenses = state.transactions.filter((item) => item.kind === "expense");
  const cycleTransactions = demoTransactionsInPeriod(state.transactions, "cycle", state.settings.cycleDay);
  const amountTotal = cycleTransactions.filter((item) => item.kind === "expense").reduce((sum, item) => sum + item.amount, 0);
  const todayTotal = demoTransactionsInPeriod(expenses, "today", state.settings.cycleDay).reduce((sum, item) => sum + item.amount, 0);
  const weekTotal = demoTransactionsInPeriod(expenses, "week", state.settings.cycleDay).reduce((sum, item) => sum + item.amount, 0);
  const everydayBalance = state.accounts.filter((account) => account.kind !== "savings").reduce((sum, account) => sum + account.balance, 0);
  const incomeTotal = cycleTransactions.filter((item) => item.kind === "income").reduce((sum, item) => sum + item.amount, 0);
  const cashflowForecast = calculateCashflowForecast(state.accounts, state.bills, state.settings.cycleDay);
  const pendingReceipts = state.receipts.filter((receipt) => receipt.status === "pending");
  const pendingReceiptCount = pendingReceipts.length;
  const recentExpenses = state.transactions.filter((item) => item.kind === "expense")
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  const wideLayout = Platform.OS === "web" && width > 820;
  useEffect(() => {
    if (screen === "home" || (screen === "welcome" && needsOnboarding)) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      goBack();
      return true;
    });
    return () => subscription.remove();
  }, [screen, backTarget, needsOnboarding]);
  const reset = async () => {
    if (localMode) {
      if (!await finance.run({ type: "fixtures.reset" })) return;
    } else {
      setState(resetDemoState());
    }
    setSelectedReceiptId(null);
    setSelectedTransactionId(null);
    setAccountId("daily");
    setTransferFrom("daily");
    setTransferTo("savings");
    setGoalSourceId("daily");
    setShowWeekAmount(false);
    setShowBalanceAmount(false);
    setSelectedPeriodKey("cycle:0"); setPeriodPickerMode("cycle"); setActivityPeriodKey(null); setActivityWalletId(null); setCashAdjustmentDraft(null);
    switchTab("home");
  };
  const selectReceipt = (id: string) => {
    const receipt = state.receipts.find((item) => item.id === id);
    if (!receipt) return;
    setSelectedReceiptId(id); setReceiptTitle(receipt.title); setReceiptAmount(receipt.amount > 0 ? String(receipt.amount) : ""); setReceiptDate(receipt.date); setReceiptAccountId(receipt.accountId); go("receiptReview");
  };
  const uploadedPhotos = useRef(new Map<string, string>());
  const pickPhoto = async (camera: boolean) => {
    if (localMode && !connectedMode) { await captureSampleReceipt(); return; }
    setPhotoError(false); setCameraBlocked(false);
    try {
      if (camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) { if (permission.canAskAgain) setPhotoError(true); else setCameraBlocked(true); return; }
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.8 };
      const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets[0];
      const uri = asset?.uri;
      if (!uri) { setPhotoError(true); return; }
      // The picker re-encodes into a new file each time, so key the upload by the photo's content.
      const key = connectedMode ? await photoKey(uri).catch(() => uri) : uri;
      if (connectedMode) {
        // Photo goes to the user's Drive; the receipt waits in the inbox with empty fields for review.
        // Reuse the Drive file if this photo was uploaded but its receipt was not saved yet.
        const photoFileId = await uploadOnce(uploadedPhotos.current, key, () => uploadReceiptPhoto(uri));
        if (!photoFileId) { setPhotoError(true); return; }
        if (!await finance.run({ type: "receipt.photo", input: { accountId, photoFileId } })) return;
        uploadedPhotos.current.delete(key);
        go("inbox");
        return;
      }
      setState((current) => captureDemoPhoto(current, uri, accountId));
      go("inbox");
    } catch {
      setPhotoError(true);
    }
  };
  const selectTransaction = (id: string) => {
    const transaction = state.transactions.find((item) => item.id === id);
    if (!transaction) return;
    setConfirmUndo(false); setTransactionVersion(transaction.version ?? 0);
    setSelectedTransactionId(id); setTransactionTitle(transaction.title); setTransactionAmount(String(transaction.amount)); setTransactionCategory(transaction.category); setTransactionAccountId(transaction.accountId); go("transaction");
  };
  const openWalletRename = (id: string) => {
    if (finance.source !== "local") return;
    const wallet = state.accounts.find((item) => item.id === id);
    if (!wallet) return;
    setWalletRenameId(id); setWalletRenameExpectedName(wallet.name); setWalletRenameDraft(wallet.name); setWalletRenameError(null);
    go("wallet-rename");
  };
  const saveWalletRename = async () => {
    const name = walletRenameDraft.trim();
    if (finance.source !== "local" || !walletRenameId || !name || name.length > 200) { setWalletRenameError("invalid"); return; }
    setWalletRenameError(null);
    const saved = await finance.run({ type: "account.rename", input: { accountId: walletRenameId, expectedName: walletRenameExpectedName, name } });
    if (!saved) { setWalletRenameError("save"); return; }
    goBack();
  };
  const openTransactionDate = (transaction: DemoTransaction) => {
    if (finance.source !== "local" || transaction.kind !== "expense" || transaction.receiptId || transaction.statementKey || transaction.billId || transaction.nextBillId) return;
    setTransactionDateDraft(transaction.date); setTransactionDateError(null); go("transaction-date");
  };
  const saveTransactionDate = async () => {
    const transaction = state.transactions.find((item) => item.id === selectedTransactionId);
    if (finance.source !== "local" || !transaction || transaction.kind !== "expense" || transaction.receiptId || transaction.statementKey || transaction.billId || transaction.nextBillId || !isDateOnly(transactionDateDraft)) {
      setTransactionDateError("invalid"); return;
    }
    setTransactionDateError(null);
    const saved = await finance.run({ type: "transaction.edit", transactionId: transaction.id, input: {
      title: transaction.title, category: transaction.category, amount: transaction.amount,
      accountId: transaction.accountId, date: transactionDateDraft, version: transactionVersion,
    } });
    if (!saved) { setTransactionDateError("save"); return; }
    const updated = saved.state.transactions.find((item) => item.id === transaction.id);
    setTransactionVersion(updated?.version ?? transactionVersion + 1);
    goBack();
  };
  const openCashAdjustment = (accountId: string) => {
    if (finance.source !== "local" || finance.busy || finance.pending) return;
    const account = state.accounts.find((item) => item.id === accountId);
    if (!account || account.kind !== "cash" || !Number.isSafeInteger(account.balance) || account.balance < 0) return;
    setCashAdjustmentDraft({
      accountId, expectedBalance: account.balance, countedAmount: "", countedBalance: null,
      countDate: demoLocalDate(), stale: false, error: false, commandPending: false,
      knownAdjustmentIds: (state.cashAdjustments ?? []).map((item) => item.id),
    });
    setActivityPeriodKey(null);
    go("cash-count");
  };
  const setCashCountedAmount = (countedAmount: string) => {
    setCashAdjustmentDraft((current) => current ? { ...current, countedAmount, error: false } : current);
  };
  const reviewCashAdjustment = () => {
    const draft = cashAdjustmentDraft;
    if (!draft || finance.source !== "local") return;
    const raw = draft.countedAmount.trim();
    const countedBalance = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(countedBalance) || countedBalance < 0) {
      setCashAdjustmentDraft({ ...draft, error: true });
      return;
    }
    const account = state.accounts.find((item) => item.id === draft.accountId);
    setCashAdjustmentDraft({ ...draft, countedBalance, error: false, stale: !account || account.kind !== "cash" || account.balance !== draft.expectedBalance });
    go("cash-adjustment-review");
  };
  const cancelCashAdjustment = () => {
    setCashAdjustmentDraft(null);
    if (screen === "cash-adjustment-review") {
      setHistory((previous) => previous.slice(0, -2));
      setScreen("activity");
    } else {
      goBack();
    }
  };
  const finishCashAdjustment = (snapshot: LocalSnapshot) => {
    const draft = cashAdjustmentDraft;
    if (!draft || draft.countedBalance === null) return false;
    const adjustments = snapshot.state.cashAdjustments ?? [];
    const adjustment = (snapshot.entityId ? adjustments.find((item) => item.id === snapshot.entityId) : undefined)
      ?? adjustments.find((item) => !draft.knownAdjustmentIds.includes(item.id) && item.accountId === draft.accountId && item.expectedBalance === draft.expectedBalance && item.countedBalance === draft.countedBalance);
    if (!adjustment || adjustment.accountId !== draft.accountId || adjustment.expectedBalance !== draft.expectedBalance || adjustment.countedBalance !== draft.countedBalance || adjustment.delta !== draft.countedBalance - draft.expectedBalance) {
      setCashAdjustmentDraft({ ...draft, error: true });
      return false;
    }
    setActivityWalletId(draft.accountId);
    setActivityPeriodKey(null);
    setCashAdjustmentDraft(null);
    setHistory((previous) => previous.slice(0, -2));
    setScreen("activity");
    return true;
  };
  const confirmCashAdjustment = async () => {
    const draft = cashAdjustmentDraft;
    if (finance.source !== "local" || finance.busy || finance.pending || !draft || draft.stale || draft.countedBalance === null) return;
    const delta = draft.countedBalance - draft.expectedBalance;
    if (!Number.isSafeInteger(delta) || delta === 0) return;
    setCashAdjustmentDraft({ ...draft, error: false, commandPending: true });
    const saved = await finance.run({ type: "cash.adjust", input: {
      accountId: draft.accountId, expectedBalance: draft.expectedBalance, countedBalance: draft.countedBalance,
    } });
    if (!saved) { setCashAdjustmentDraft((current) => current ? { ...current, error: true } : current); return; }
    finishCashAdjustment(saved);
  };
  const reviewCashAdjustmentAgain = async () => {
    const draft = cashAdjustmentDraft;
    if (finance.source !== "local" || finance.busy || finance.pending || !draft || !draft.stale) return;
    const refreshed = await finance.run();
    if (!refreshed) { setCashAdjustmentDraft((current) => current ? { ...current, error: true } : current); return; }
    const account = refreshed.state.accounts.find((item) => item.id === draft.accountId && item.kind === "cash");
    if (!account || !Number.isSafeInteger(account.balance) || account.balance < 0) {
      setCashAdjustmentDraft((current) => current ? { ...current, error: true } : current);
      return;
    }
    setCashAdjustmentDraft({ ...draft, expectedBalance: account.balance, countedAmount: "", countedBalance: null,
      countDate: demoLocalDate(), stale: false, error: false, commandPending: false,
      knownAdjustmentIds: (refreshed.state.cashAdjustments ?? []).map((item) => item.id),
    });
    goBack();
  };
  const retryCashAdjustment = async () => {
    if (finance.source !== "local" || finance.busy || !finance.pending || !cashAdjustmentDraft?.commandPending) return null;
    const retried = await finance.run(undefined, true);
    if (!retried) return null;
    finishCashAdjustment(retried);
    return retried;
  };
  const accountNameFor = (id?: string) =>
    translateData(state.accounts.find((account) => account.id === id)?.name ?? "", language);
  const transactionKindLabel = (kind: DemoTransaction["kind"]) =>
    t(kind === "transfer" ? "demo.filter.transfer" : kind === "income" ? "demo.incomeCategory" : "demo.spendingKind");
  const transactionListRow = (transaction: DemoTransaction) => {
    const { id, kind, amount, title, category, date, accountId, toAccountId } = transaction;
    const account = kind === "transfer"
      ? [accountNameFor(accountId), accountNameFor(toAccountId)].filter(Boolean).join(" → ")
      : accountNameFor(accountId);
    const classification = kind === "expense"
      ? category ? translateData(category, language) : t("demo.uncategorized")
      : transactionKindLabel(kind);
    return (
      <Tap label={kind === "transfer" ? transactionKindLabel(kind) : translateData(title, language)} key={id} onPress={() => selectTransaction(id)} style={styles.row} testID={`transaction-${id}`}>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionName}>{kind === "transfer" ? transactionKindLabel(kind) : translateData(title, language)}</Text>
          <Text style={styles.rowMeta}>{dateLabel(date, language)} · {classification}</Text>
        </View>
        <View style={styles.transactionEnd}>
          <Text style={styles.transactionAmount}>{kind === "expense" ? "−" : kind === "income" ? "+" : "↔"}{money(amount, language)}</Text>
          {account ? <Text style={[styles.rowMeta, styles.transactionAccount]}>{account}</Text> : null}
        </View>
      </Tap>
    );
  };
  const finishReceipt = async (id: string, advance = false) => {
    if (!receiptTitle.trim() || !isDemoReceiptDate(receiptDate) || !/^\d+$/.test(receiptAmount.trim()) || !Number.isSafeInteger(Number(receiptAmount)) || Number(receiptAmount) <= 0) { setFormError(true); return; }
    const next = advance ? state.receipts.find((item) => item.status === "pending" && item.id !== id) : undefined;
    const input = { title: receiptTitle, amount: numericValue(receiptAmount), date: receiptDate.trim(), accountId: receiptAccountId };
    if (localMode) { if (!await finance.run({ type: "receipt.approve", receiptId: id, input })) return; }
    else setState((current) => approveDemoReceipt(editDemoReceipt(current, id, input), id));
    if (next) selectReceipt(next.id);
    else switchTab("inbox");
  };
  const saveReceiptForLater = async (id: string) => {
    const rawAmount = receiptAmount.trim();
    const amount = rawAmount ? Number(rawAmount) : 0;
    if ((rawAmount && !/^\d+$/.test(rawAmount)) || !Number.isSafeInteger(amount) || amount < 0) { setFormError(true); return; }
    const input = { title: receiptTitle, amount, date: receiptDate, accountId: receiptAccountId };
    if (localMode) { if (!await finance.run({ type: "receipt.update", receiptId: id, input })) return; }
    else setState((current) => saveDemoReceiptDraft(current, id, input));
    setSelectedReceiptId(null);
    switchTab("inbox");
  };
  const captureSampleReceipt = async () => {
    if (localMode) {
      if (finance.busy || finance.pending) return;
      const result = await finance.run({ type: "receipt.mock", input: { accountId } });
      if (result) go("inbox");
      return;
    }
    const date = demoLocalDate();
    const title = t("demo.groceries");
    const amount = MOCK_DEMO_RECEIPT_AMOUNT;
    const captured = mockScanDemoReceipt(state, { title, amount, date, accountId });
    if (captured === state) return;
    const id = captured.receipts[0].id;
    setState(captured);
    setSelectedReceiptId(id);
    setReceiptTitle(title);
    setReceiptAmount(String(amount));
    setReceiptDate(date);
    setReceiptAccountId(accountId);
    go("inbox");
  };
  const createAccount = async () => {
    setAccountFormError(false);
    const openingBalance = accountBalance.trim();
    const balance = Number(openingBalance);
    if (!accountName.trim() || (needsOnboarding && !openingBalance) ||
        (openingBalance && !/^\d+$/.test(openingBalance)) || !Number.isSafeInteger(balance)) {
      setAccountFormError(true);
      return;
    }
    const input = { name: accountName, kind: accountKind, balance };
    if (localMode) {
      const saved = await finance.run({ type: needsOnboarding ? "onboarding.complete" : "account.create", input });
      if (!saved) return;
      if (screen === "setup" && saved.entityId) setAccountId(saved.entityId);
    } else {
      setState((current) => addDemoAccount(current, input));
    }
    setAccountName("");
    setAccountBalance("");
    setAccountFormError(false);
    if (accountKind === "savings") setShowSavings(true);
    if (screen === "setup") switchTab("home");
  };

  const saveExpense = async () => {
    if (!expenseTitle.trim() || !isDemoReceiptDate(expenseDate) || !/^\d+$/.test(expenseAmount.trim()) || !Number.isSafeInteger(Number(expenseAmount)) || Number(expenseAmount) <= 0) { setFormError(true); return; }
    const input = { title: expenseTitle, category: expenseCategory, amount: numericValue(expenseAmount), kind: "expense" as const, accountId, date: expenseDate };
    if (localMode) { if (!await finance.run({ type: "transaction.create", input })) return; }
    else setState((s) => addDemoTransaction(s, input));
    setExpenseTitle(""); setExpenseAmount("");
    const nextDate = demoLocalDate(); setExpenseDate(nextDate); setExpenseDateInput(formatExpenseDate(nextDate));
    setExpenseCategory("Other");
    go("home");
  };
  const changeExpenseDate = (value: string) => { setExpenseDateInput(value); setExpenseDate(parseExpenseDate(value)); };

  const transferMoney = async () => {
    setFormError(false);
    const amount = Number(transferAmount);
    const from = state.accounts.find((account) => account.id === transferFrom);
    if (!/^\d+$/.test(transferAmount.trim()) || !Number.isSafeInteger(amount) || amount <= 0 ||
        !from || from.balance < amount || transferFrom === transferTo ||
        !state.accounts.some((account) => account.id === transferTo)) {
      setFormError(true);
      return;
    }
    if (localMode) {
      if (!await finance.run({ type: "account.transfer", input: { fromId: transferFrom, toId: transferTo, amount } })) return;
    } else {
      setState((current) => transferDemoMoney(current, transferFrom, transferTo, amount));
    }
    setFormError(false);
    setTransferAmount("");
  };

  const saveTransaction = async (transaction: DemoTransaction) => {
    const amount = Number(transactionAmount);
    if (!transactionTitle.trim() || !/^\d+$/.test(transactionAmount.trim()) ||
        !Number.isSafeInteger(amount) || amount <= 0) {
      setFormError(true);
      return;
    }
    setFormError(false);
    const input = { title: transactionTitle, category: transactionCategory, amount, accountId: transactionAccountId };
    if (localMode) {
      if (!await finance.run({ type: "transaction.edit", transactionId: transaction.id, input: { ...input, version: transactionVersion } })) return;
    } else {
      setState((current) => editDemoTransaction(current, transaction.id, input));
    }
    go("activity");
  };

  const undoTransaction = async (transaction: DemoTransaction) => {
    if (localMode) {
      if (!await finance.run({ type: "transaction.undo", transactionId: transaction.id, input: { version: transactionVersion } })) return;
    } else {
      setState((current) => reverseDemoTransaction(current, transaction.id));
    }
    setConfirmUndo(false);
    go("activity");
  };

  const saveCycleDay = async () => {
    const day = Number(cycleInput);
    setFormError(false);
    if (!/^\d+$/.test(cycleInput.trim()) || !Number.isInteger(day) || day < 1 || day > MAX_CYCLE_DAY) {
      setFormError(true);
      return;
    }
    if (localMode) {
      if (!await finance.run({ type: "cashflow.cycle", input: { day } })) return;
    } else {
      setState((current) => setDemoCycleDay(current, day));
    }
    setCycleInput(String(day));
  };

  const openBill = (bill?: DemoBill) => {
    setBillEdit(bill ? { id: bill.id, version: bill.version ?? 0 } : null);
    setBillTitle(bill?.title ?? "");
    setBillAmount(bill ? String(bill.amount) : "");
    setBillDate(bill?.date ?? "");
    setBillRecurring(bill?.recurring ?? false);
    setBillReminder(bill?.reminder ?? true);
    setBillToPay(null);
    go("bill");
  };
  const selectedBill = state.bills.find((bill) => bill.id === billEdit?.id);
  const billEditOutdated = billEdit !== null && (!selectedBill || selectedBill.paid || (selectedBill.version ?? 0) !== billEdit.version);

  const saveBill = async () => {
    if (billEditOutdated) return;
    const amount = Number(billAmount);
    const due = billDate.trim();
    if (!billTitle.trim() || !isDemoBillDate(due, billRecurring, selectedBill?.date) ||
        !/^\d+$/.test(billAmount.trim()) || !Number.isSafeInteger(amount) || amount <= 0) {
      setFormError(true);
      return;
    }
    const input = { title: billTitle, amount, date: due, recurring: billRecurring, reminder: billReminder };
    if (localMode) {
      if (!await finance.run(billEdit
        ? { type: "bill.edit", billId: billEdit.id, input: { ...input, version: billEdit.version } }
        : { type: "bill.create", input })) return;
    } else {
      setState((current) => billEdit ? editDemoBill(current, billEdit.id, input) : addDemoBill(current, input));
    }
    goBack();
  };

  const markBillPaid = async (bill: DemoBill) => {
    if (localMode) {
      if (!await finance.run({ type: "bill.pay", billId: bill.id, input: { accountId: paymentAccountId, version: bill.version ?? 0 } })) return;
    } else {
      setState((current) => payDemoBill(current, bill.id, paymentAccountId));
    }
    setBillToPay(null);
  };

  const saveGoal = async () => {
    setFormError(false);
    const targetInput = goalTarget.trim();
    const name = goalName.trim();
    if (!name && !targetInput) return;
    const target = Number(targetInput);
    if ((goalName && !name) || (targetInput && (!/^\d+$/.test(targetInput) || !Number.isSafeInteger(target) || target <= 0))) {
      setFormError(true);
      return;
    }
    if (localMode) {
      const input = { ...(name ? { name } : {}), ...(targetInput ? { target } : {}) };
      if (!await finance.run({ type: "goal.update", input })) return;
    } else {
      setState((current) => updateDemoGoal(current, { name: name || current.goal.name, target: targetInput ? target : current.goal.target }));
    }
    setGoalName("");
    setGoalTarget("");
  };

  const moveToSavings = async () => {
    const amount = Number(goalContribution);
    const source = state.accounts.find((account) => account.id === goalSourceId && account.kind !== "savings");
    const destination = state.accounts.find((account) => account.id === state.goal.accountId && account.kind === "savings");
    setGoalContributionError(false);
    if (!/^\d+$/.test(goalContribution.trim()) || !Number.isSafeInteger(amount) || amount <= 0 ||
        !source || source.balance < amount || !destination) {
      setGoalContributionError(true);
      return;
    }
    if (localMode) {
      if (!await finance.run({ type: "goal.contribute", input: { amount, fromId: source.id } })) return;
    } else {
      setState((current) => contributeToDemoGoal(current, amount, source.id));
    }
    setGoalContribution("");
  };

  const setPreference = async (key: "notifications" | "coaching", value: boolean) => {
    if (key === "notifications") {
      setNotificationNotice(null);
      if (value && remindersSupported) {
        // Ask Android first; keep the switch off unless the person allows notifications.
        const permission = await requestReminderPermission(t("demo.reminderChannel")).catch(() => "denied" as const);
        if (permission !== "granted") { setNotificationNotice(permission === "blocked" ? "demo.notificationsBlocked" : "demo.notificationsDenied"); return; }
      }
      if (!value) await cancelReminders().catch(() => {});
      if (value && !remindersSupported) setNotificationNotice("demo.notificationsAppOnly");
    }
    if (localMode) {
      await finance.run({ type: "settings.update", input: { key, value } });
    } else {
      setState((current) => current.settings[key] === value ? current : toggleDemoSetting(current, key));
    }
  };

  const switchLanguage = async () => {
    const value = language === "en" ? "id" : "en";
    if (localMode) {
      await finance.run({ type: "settings.update", input: { key: "language", value } });
    } else {
      setDemoLanguage(value);
    }
  };

  const respondToCoaching = async (choice: "helpful" | "skip") => {
    if (localMode) {
      await finance.run({ type: "coaching.respond", input: { choice } });
    } else {
      setState((current) => saveDemoCoachingChoice(current, choice));
    }
  };

  const saveCheckIn = async (answer: "steady" | "concern") => {
    if (localMode) {
      await finance.run({ type: "wellbeing.checkin", input: { answer } });
    } else {
      setState((current) => saveDemoCheckIn(current, answer));
    }
  };

  const accountError = accountFormError ? <Text accessibilityRole="alert" style={styles.errorText}>{t("demo.accountInvalid")}</Text> : null;
  const expenseAccounts = state.accounts.map((account) => ({ value: account.id, label: translateData(account.name, language) }));
  return {
    cameraBlocked, notificationNotice, remindersSupported,
    joinCode, setJoinCode,
    saveExpense, changeExpenseDate,
    router, width, webReady, setWebReady, demoLanguage, setDemoLanguage, selectedScreen, setScreen,
    history, setHistory, connectedMode, localMode, finance, localMobile, needsOnboarding, screen,
    screenScroll, demoState, setDemoState, unwired, setUnwired, state, language, setState,
    expenseTitle, setExpenseTitle, expenseAmount, setExpenseAmount, expenseDate, setExpenseDate, expenseDateInput, setExpenseDateInput,
    expenseCategory, setExpenseCategory, formError, setFormError, accountFormError, setAccountFormError, photoError, setPhotoError,
    accountMessage, setAccountMessage, incomeTitle, setIncomeTitle, incomeAmount, setIncomeAmount, incomeDate, setIncomeDate,
    accountId, setAccountId, accountName, setAccountName, accountBalance, setAccountBalance, accountKind, setAccountKind,
    showSavings, setShowSavings, showWeekAmount, setShowWeekAmount, showBalanceAmount, setShowBalanceAmount, transferFrom, setTransferFrom,
    transferTo, setTransferTo, transferAmount, setTransferAmount, selectedReceiptId, setSelectedReceiptId, receiptTitle, setReceiptTitle,
    receiptAmount, setReceiptAmount, receiptDate, setReceiptDate, receiptAccountId, setReceiptAccountId, selectedTransactionId, setSelectedTransactionId,
    transactionVersion, setTransactionVersion, confirmUndo, setConfirmUndo, transactionTitle, setTransactionTitle, transactionAmount, setTransactionAmount,
    transactionCategory, setTransactionCategory, transactionAccountId, setTransactionAccountId, activitySearch, setActivitySearch, activityFilter, setActivityFilter,
    spendingPeriod, setSpendingPeriod, selectedPeriodKey, setSelectedPeriodKey, periodPickerMode, setPeriodPickerMode,
    activityPeriodKey, setActivityPeriodKey, activityWalletId, setActivityWalletId,
    walletRenameId, walletRenameDraft, setWalletRenameDraft, walletRenameError, saveWalletRename,
    transactionDateDraft, setTransactionDateDraft, transactionDateError, saveTransactionDate,
    cashAdjustmentDraft, setCashCountedAmount, openCashAdjustment, reviewCashAdjustment,
    cancelCashAdjustment, confirmCashAdjustment, reviewCashAdjustmentAgain, retryCashAdjustment,
    billEdit, setBillEdit, billTitle, setBillTitle, billAmount, setBillAmount,
    billDate, setBillDate, billRecurring, setBillRecurring, billReminder, setBillReminder, cycleInput, setCycleInput,
    billToPay, setBillToPay, paymentAccountId, setPaymentAccountId, showOtherUpcoming, setShowOtherUpcoming, goalName, setGoalName, goalTarget, setGoalTarget,
    goalContribution, setGoalContribution, goalSourceId, setGoalSourceId, goalContributionError, setGoalContributionError, accountKey, t,
    financeRef, refreshConnected, accountKindLabel, go, switchTab, backTarget, goBack, openSampleHome,
    button, field, row, choice, expenses, cycleTransactions, amountTotal, todayTotal,
    weekTotal, everydayBalance, incomeTotal, cashflowForecast, pendingReceipts, pendingReceiptCount, recentExpenses, wideLayout, reset,
    selectReceipt, pickPhoto, selectTransaction, openWalletRename, openTransactionDate, accountNameFor, transactionKindLabel, transactionListRow, finishReceipt, saveReceiptForLater,
    captureSampleReceipt, createAccount, transferMoney, saveTransaction, undoTransaction, saveCycleDay, openBill, selectedBill,
    billEditOutdated, saveBill, markBillPaid, saveGoal, moveToSavings, setPreference, switchLanguage, respondToCoaching,
    saveCheckIn, accountError, expenseAccounts,
  };
}

export type Demo = ReturnType<typeof useDemoController>;
const DemoContext = createContext<Demo | null>(null);

/** One store for all 18 screens. Screens read it with useDemo(). */
export function DemoProvider({ children }: { children: ReactNode }) {
  const value = useDemoController();
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): Demo {
  const value = useContext(DemoContext);
  if (!value) throw new Error("useDemo must be used inside DemoProvider");
  return value;
}
