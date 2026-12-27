import { WelcomeScreen } from "./WelcomeScreen";
import { SetupScreen } from "./SetupScreen";
import { HomeScreen } from "./HomeScreen";
import { MoneyScreen } from "./MoneyScreen";
import { ExpenseScreen } from "./ExpenseScreen";
import { ReceiptScreen } from "./ReceiptScreen";
import { InboxScreen } from "./InboxScreen";
import { ReceiptReviewScreen } from "./ReceiptReviewScreen";
import { IncomeScreen } from "./IncomeScreen";
import { ActivityScreen } from "./ActivityScreen";
import { TransactionScreen } from "./TransactionScreen";
import { TransactionDateScreen } from "./TransactionDateScreen";
import { WalletRenameScreen } from "./WalletRenameScreen";
import { CashCountRouteScreen } from "./CashCountRouteScreen";
import { CashAdjustmentReviewRouteScreen } from "./CashAdjustmentReviewRouteScreen";
import { SpendingScreen } from "./SpendingScreen";
import { SpendingPeriodScreen } from "./SpendingPeriodScreen";
import { AccountsScreen } from "./AccountsScreen";
import { PlansScreen } from "./PlansScreen";
import { BillScreen } from "./BillScreen";
import { GoalScreen } from "./GoalScreen";
import { CoachingScreen } from "./CoachingScreen";
import { SettingsScreen } from "./SettingsScreen";
import { WellbeingScreen } from "./WellbeingScreen";
import { SpacesScreen } from "./SpacesScreen";
import { JoinScreen } from "./JoinScreen";
import type { ComponentType } from "react";
import type { Screen } from "../model";

/** Screen key → component. Add a screen here and to `screens` in model.ts. */
export const screenComponents: Record<Screen, ComponentType> = {
  welcome: WelcomeScreen,
  setup: SetupScreen,
  home: HomeScreen,
  money: MoneyScreen,
  expense: ExpenseScreen,
  receipt: ReceiptScreen,
  inbox: InboxScreen,
  receiptReview: ReceiptReviewScreen,
  income: IncomeScreen,
  activity: ActivityScreen,
  transaction: TransactionScreen,
  "transaction-date": TransactionDateScreen,
  "wallet-rename": WalletRenameScreen,
  spending: SpendingScreen,
  "spending-period": SpendingPeriodScreen,
  "cash-count": CashCountRouteScreen,
  "cash-adjustment-review": CashAdjustmentReviewRouteScreen,
  accounts: AccountsScreen,
  plans: PlansScreen,
  bill: BillScreen,
  goal: GoalScreen,
  coaching: CoachingScreen,
  settings: SettingsScreen,
  wellbeing: WellbeingScreen,
  spaces: SpacesScreen,
  join: JoinScreen,
};
