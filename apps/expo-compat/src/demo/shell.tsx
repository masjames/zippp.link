// Frame around the active screen: connection gate, status bar, header, sidebar and bottom tabs.
import { Tap } from "../ui";
import { ConnectGate, gateFor } from "../connect-gate";
import { AccessibilityInfo, findNodeHandle, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { type Screen, screens, titleKeys } from "./model";
import { ScreenFrame } from "../design/components";
import { Camera, Keyboard, List, Settings, Sun, UserRound, Wallet } from "lucide-react-native";
import { ZipppIcon } from "../design/ZipppIcon";
import { copy } from "../copy";
import { screenComponents } from "./screens";
import { styles } from "./styles";
import { useDemo } from "./store";
import { zipppColors, zipppTheme } from "../../tamagui.config";
import { type ComponentRef, useEffect, useRef } from "react";

const primaryTabs = [
  { screen: "home", Icon: Sun },
  { screen: "activity", Icon: List },
  { screen: "money", Icon: Wallet },
] as const;
const topLevel = new Set<Screen>(primaryTabs.map(({ screen }) => screen));
const moneyRoutes = new Set<Screen>(["money", "plans", "bill", "goal", "accounts"]);
const v11Headings = new Set<Screen>([...topLevel, "plans", "spending-period", "transaction-date", "wallet-rename", "cash-count", "cash-adjustment-review"]);
const webFocusHeadings = new Set<Screen>(["money", "activity", "plans", "spending-period", "transaction", "transaction-date", "wallet-rename", "cash-count", "cash-adjustment-review"]);

export function DemoShell() {
  const { backTarget, cashAdjustmentDraft, connectedMode, finance, go, goBack, language, localMobile, localMode, refreshConnected, retryCashAdjustment, screen, screenScroll, setExpenseAmount, setExpenseTitle, setIncomeAmount, setIncomeTitle, setUnwired, switchTab, t, unwired, webReady, wideLayout } = useDemo();
  const ActiveScreen = screenComponents[screen];
  const headingRef = useRef<ComponentRef<typeof Text>>(null);
  const previousFocusScreen = useRef(screen);
  useEffect(() => {
    const changed = previousFocusScreen.current !== screen;
    previousFocusScreen.current = screen;
    if (Platform.OS === "web") {
      if (!changed || !webFocusHeadings.has(screen)) return;
      const active = document.activeElement;
      if (active instanceof HTMLElement && active !== document.body && active !== document.documentElement && active.isConnected) return;
      (headingRef.current as unknown as HTMLElement | null)?.focus();
      return;
    }
    if (screen !== "money" && screen !== "activity" && screen !== "spending-period" && screen !== "wallet-rename" && screen !== "transaction-date" && screen !== "cash-count" && screen !== "cash-adjustment-review") return;
    const frame = requestAnimationFrame(() => {
      const target = findNodeHandle(headingRef.current);
      if (target != null) AccessibilityInfo.setAccessibilityFocus(target);
    });
    return () => cancelAnimationFrame(frame);
  }, [screen]);
  const refreshKey = finance.queue === "pending" ? "demo.localRetry" : connectedMode ? "demo.connectedRefresh" : "demo.localRefresh";
  const activeTab: Screen = screen === "activity" || screen === "transaction" || screen === "transaction-date" || screen === "wallet-rename" || screen === "cash-count" || screen === "cash-adjustment-review" ? "activity" : moneyRoutes.has(screen) ? "money" : "home";
  const todayLabel = new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-GB", { weekday: "long", day: "numeric", month: "short" }).format(new Date());
  const showBottomNav = !["welcome", "setup", "receiptReview", "spending-period"].includes(screen);
  const screenNav = (item: Screen, index: number) => (
    <Tap label={t(titleKeys[item])} key={item} onPress={() => go(item)} style={[styles.route, !wideLayout && styles.routeCompact, screen === item && styles.routeSelected]} testID={`route-${item}`} selected={screen === item}>
      <Text style={styles.routeNumber}>{String(index + 1).padStart(2, "0")}</Text>
      <Text style={[styles.routeText, screen === item && styles.routeSelectedText]}>{t(titleKeys[item])}</Text>
    </Tap>
  );
  // Connected mode talks about the user's Sheet, never a local service or this computer.
  const statusKey = (key: string) => connectedMode ? key.replace("demo.local", "demo.sheet") : key;
  const localIssue = finance.queue === "pending" ? "demo.localPending"
    : finance.queue === "unavailable" ? statusKey("demo.localQueueUnavailable")
    : finance.failure === "rejected" ? statusKey("demo.localRejected")
    : finance.failure === "unavailable" ? statusKey(finance.snapshot ? "demo.localStale" : "demo.localUnavailable")
    : null;
  const localStatus = localMode ? <View style={styles.localStatus}>
    {connectedMode ? null : <Text style={styles.localDetail}>{t("demo.localTest")}</Text>}
    <View style={styles.localMeta}>
      {connectedMode ? null : <Text style={styles.localDetail}>{t(finance.identity === "test-a" ? "demo.localUserA" : "demo.localUserB")}</Text>}
      {finance.checkedAt !== null ? <Text style={styles.localDetail}>{t("demo.localLastCheck").replace("{time}",
        new Date(finance.checkedAt).toLocaleString(language === "id" ? "id-ID" : "en", { dateStyle: "medium", timeStyle: "short" }))}</Text> : null}
    </View>
    {finance.busy ? <Text aria-live="polite" style={styles.localDetail}>{t(statusKey(finance.snapshot ? "demo.localWorking" : "demo.localLoading"))}</Text> : null}
    {localIssue ? <Text accessibilityRole="alert" style={styles.errorText}>{t(localIssue)}</Text> : null}
    {screen === "activity" && finance.statementImported ? <Text aria-live="polite" style={styles.localConfirmation}>{t("demo.statement.saved")}</Text> : null}
    {unwired ? <Text accessibilityRole="alert" style={styles.errorText}>{t(connectedMode ? "demo.sheetUnwired" : "demo.localUnwired")}</Text> : null}
    <View style={styles.localActions}>
      <Tap label={t(refreshKey)} style={styles.localActionControl} disabled={finance.busy} onPress={async () => {
        const retry = finance.pending;
        const cashRetry = retry && cashAdjustmentDraft?.commandPending === true;
        const result = cashRetry ? await retryCashAdjustment() : await finance.run(undefined, retry);
        if (!result) return;
        setUnwired(false);
        if (retry && !cashRetry && screen !== "activity") {
          setExpenseTitle(""); setExpenseAmount(""); setIncomeTitle(""); setIncomeAmount("");
          switchTab("home");
        }
      }} testID="refresh"><Text style={styles.localAction}>{t(refreshKey)}</Text></Tap>
      {connectedMode ? null : <Tap label={t("demo.localSwitch")} style={styles.localActionControl} disabled={finance.busy || finance.pending} onPress={() => {
        if (!finance.switchIdentity()) return;
        switchTab("home");
        setUnwired(false);
      }}><Text style={styles.localAction}>{t("demo.localSwitch")}</Text></Tap>}
    </View>
  </View> : null;
  const gate = connectedMode && !finance.busy ? gateFor(finance.failureCode) : null;
  if (gate) return (
    <SafeAreaView style={styles.page}>
      <ConnectGate reason={gate} detail={finance.failureDetail} t={t} onReady={refreshConnected} />
    </SafeAreaView>
  );
  if (Platform.OS === "web" && !webReady) return (
    <SafeAreaView style={styles.page}>
      <View style={styles.previewLoading}>
        <Text aria-live="polite" style={styles.body}>{copy(connectedMode ? "demo.sheetLoading" : "demo.loadingPreview", "en")}</Text>
      </View>
    </SafeAreaView>
  );
  if (localMode && !finance.snapshot) return <SafeAreaView style={styles.page}>{localStatus}</SafeAreaView>;
  return (
    <SafeAreaView style={[styles.page, wideLayout && styles.pageWide]}>
      {localStatus}
      <View style={[styles.workbench, wideLayout && styles.workbenchWide]}>
        {wideLayout ? <View style={styles.sidebar}>
          <ScrollView
            horizontal={!wideLayout}
            style={[styles.routeList, !wideLayout && styles.routeListMobile]}
            contentContainerStyle={!wideLayout ? styles.routeListContentMobile : undefined}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
          >
            {screens.map((item, index) => screenNav(item, index))}
          </ScrollView>
        </View> : null}
        <View style={[styles.previewColumn, wideLayout && styles.previewColumnWide]}>
          <View style={[styles.phone, !wideLayout && styles.phoneMobile]}>
            <View style={styles.appShell} testID={`screen-${screen}`}>
              {screen === "welcome" ? null : (
                <View style={[styles.appHeader, v11Headings.has(screen) && styles.appHeaderPrimary]}>
                  {screen === "home" ? (
                    <Text accessibilityRole="header" style={styles.todayDate}>{todayLabel}</Text>
                  ) : (
                    <View style={styles.backRow}>
                      {!topLevel.has(screen) ? <Tap label={t("demo.backTo").replace("{screen}", t(titleKeys[backTarget]))} onPress={goBack} style={[styles.backButton, (screen === "plans" || screen === "spending-period" || screen === "cash-count" || screen === "cash-adjustment-review") && styles.backButtonPrimary]} testID="back">
                        <ZipppIcon name="arrow-left" size={20} color={zipppTheme.textPrimary} />
                      </Tap> : null}
                      <Text ref={headingRef} accessibilityRole="header" {...(Platform.OS === "web" && webFocusHeadings.has(screen) ? { tabIndex: -1 } as any : {})} style={[styles.appTitle, v11Headings.has(screen) && styles.appTitlePrimary]}>{t(titleKeys[screen])}</Text>
                    </View>
                  )}
                  {screen !== "settings" && (screen === "home" || !v11Headings.has(screen)) && !(localMobile && screen === "setup") ? (
                    <Tap label={t("demo.settings")} onPress={() => go("settings")} style={[styles.headerAction, screen === "home" && styles.profileAction]} testID="header-settings">
                      {screen === "home" ? <UserRound size={20} color={zipppTheme.textPrimary} strokeWidth={1.8} aria-hidden /> : <Settings size={21} color={zipppTheme.textPrimary} strokeWidth={1.8} aria-hidden />}
                    </Tap>
                  ) : null}
                </View>
              )}
              <ScrollView ref={screenScroll} style={styles.scroll} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
              <ScreenFrame style={[styles.content, topLevel.has(screen) ? styles.primaryContent : null, screen === "spending-period" ? styles.periodPickerContent : null, screen === "expense" ? styles.expenseContent : null, screen === "welcome" ? styles.welcomeContent : null]}><ActiveScreen /></ScreenFrame>
              </ScrollView>
              {screen === "home" ? <View style={styles.todayQuickActions}>
                <Tap label={t("demo.addExpense")} onPress={() => go("expense")} style={styles.todayTypeAction} testID="today-type">
                  <Keyboard size={17} color={zipppTheme.textSecondary} aria-hidden />
                  <Text style={styles.todayTypeText}>{t("demo.v11TypeExpense")}</Text>
                </Tap>
                <Tap label={t("demo.captureReceipt")} onPress={() => go("receipt")} style={styles.todayCaptureAction} testID="tab-receipt">
                  <Camera size={18} color={zipppTheme.background} aria-hidden />
                  <Text style={styles.todayCaptureText}>{t("demo.v11CaptureShort")}</Text>
                </Tap>
              </View> : null}
              {showBottomNav ? (
                <View style={styles.bottomNav}>
                  {primaryTabs.map(({ screen: item, Icon }) => (
                    <Tap label={t(titleKeys[item])} key={item} onPress={() => switchTab(item)} style={styles.bottomItem} testID={`tab-${item}`} selected={activeTab === item}>
                      <View style={[styles.tabPill, activeTab === item && { backgroundColor: zipppColors.sageWash }]}>
                        <Icon size={20} color={activeTab === item ? zipppTheme.textPrimary : zipppTheme.textSecondary} strokeWidth={1.8} aria-hidden />
                      </View>
                      <Text style={[styles.bottomText, activeTab === item && styles.bottomActive]}>{t(titleKeys[item])}</Text>
                    </Tap>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
