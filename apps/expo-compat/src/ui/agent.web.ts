import { createAgent, registerTools } from "@ui-sdk/react/agent";
import { copy, type AppLanguage } from "../copy";

let started = false;
/**
 * Development-only UI SDK bridge: window.zipppAgent.snapshot() / act().
 * Agent actions go through the same component APIs and server checks as a
 * person. Not enabled in production builds.
 */
export function startAgentBridge(language: AppLanguage = "en"): void {
  if (started || !__DEV__ || typeof window === "undefined") return;
  started = true;
  // Presses can save financial data, so the person confirms each one.
  const allow = (step: { action: string; args?: unknown[] }) =>
    step.action !== "press" || window.confirm(copy("app.agent.confirmPress", language).replace("{label}", String(step.args?.[0] ?? "")));
  const agent = createAgent({ allow });
  Object.assign(window, { zipppAgent: agent });
  registerTools(agent, { allow });
}
