import { useEffect, useMemo, useRef, useState } from "react";
import Storage from "./local-fixture-storage";
import { randomUUID } from "expo-crypto";
import { connectedHeaders, CONNECTED_SESSION_KEY, ledgerBaseUrl } from "./connected-session";
import { createConnectedFinanceClient, createLocalFinanceClient, isDefinitiveRejection, LocalApiError, type LocalCommand, type LocalIdentity, type LocalSnapshot } from "./local-finance-client";

export type FinanceSource = "local" | "connected" | null;

// Local QA can run Web and Android against independent loopback fixtures.
const localPort = __DEV__ ? process.env.EXPO_PUBLIC_ZIPPP_LOCAL_API_PORT : undefined;
const localApiUrl = localPort && /^[1-9]\d{0,4}$/.test(localPort) && Number(localPort) <= 65535
  ? `http://127.0.0.1:${localPort}/api/local-finance`
  : undefined;

/** Command-backed finance state: synthetic local fixtures or the signed-in user's own Sheet. */
export function useLocalFinance(source: FinanceSource) {
  const enabled = source !== null;
  const [identity, setIdentity] = useState<LocalIdentity>("test-a");
  const [confirmed, setConfirmed] = useState<{ snapshot: LocalSnapshot; checkedAt: number } | null>(null);
  const [busy, setBusy] = useState(enabled);
  const [failure, setFailure] = useState<"unavailable" | "rejected" | null>(null);
  const [failureCode, setFailureCode] = useState<string | null>(null);
  const [failureDetail, setFailureDetail] = useState<Record<string, unknown>>({});
  const [queue, setQueue] = useState<"clear" | "pending" | "unavailable">("clear");
  const [statementImported, setStatementImported] = useState(false);
  const pending = queue !== "clear";
  const lock = useRef(false);
  const generation = useRef(0);
  const client = useMemo(() => source === "connected"
    ? createConnectedFinanceClient(Storage, randomUUID, ledgerBaseUrl, connectedHeaders, CONNECTED_SESSION_KEY)
    : createLocalFinanceClient(identity, Storage, randomUUID, localApiUrl), [identity, source]);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setBusy(true);
    Promise.allSettled([client.read(), client.pending()]).then(([result, queued]) => {
      if (!active) return;
      if (result.status === "fulfilled") setConfirmed({ snapshot: result.value, checkedAt: Date.now() });
      setQueue(queued.status === "fulfilled" ? queued.value ? "pending" : "clear" : "unavailable");
      setFailure(result.status === "rejected" ? "unavailable" : null);
      setFailureCode(result.status === "rejected" && result.reason instanceof LocalApiError ? result.reason.message : null);
      setFailureDetail(result.status === "rejected" && result.reason instanceof LocalApiError ? result.reason.detail : {});
      setBusy(false);
    });
    return () => { active = false; };
  }, [client, enabled]);
  async function run(command?: LocalCommand, retry = false) {
    if (busy || lock.current) return null;
    lock.current = true;
    setBusy(true);
    setStatementImported(false);
    const current = generation.current;
    try {
      const result = retry
        ? await client.retry()
        : { snapshot: command ? await client.submit(command) : await client.read(), command };
      if (current === generation.current) {
        setConfirmed({ snapshot: result.snapshot, checkedAt: Date.now() });
        setFailure(null);
        setFailureCode(null);
        setStatementImported(result.command?.type === "statement.import");
      }
      return result.snapshot;
    } catch (error) {
      if (current === generation.current) {
        setFailure(isDefinitiveRejection(error) ? "rejected" : "unavailable");
        setFailureCode(error instanceof LocalApiError ? error.message : null);
        setFailureDetail(error instanceof LocalApiError ? error.detail : {});
      }
      return null;
    }
    finally {
      const queued = await client.pending().then((item) => item ? "pending" as const : "clear" as const, () => "unavailable" as const);
      if (current === generation.current) { setQueue(queued); setBusy(false); }
      lock.current = false;
    }
  }
  function switchIdentity() {
    if (source === "connected") return;
    if (busy || lock.current || pending) return;
    generation.current += 1;
    setConfirmed(null);
    setFailure(null);
    setQueue("clear");
    setStatementImported(false);
    setBusy(true);
    setIdentity((value) => value === "test-a" ? "test-b" : "test-a");
    return true;
  }
  async function previewStatement(input: Parameters<typeof client.previewStatement>[0]) {
    if (busy || lock.current || pending) return null;
    lock.current = true;
    setBusy(true);
    try { return await client.previewStatement(input); }
    finally { lock.current = false; setBusy(false); }
  }
  return {
    source, identity, snapshot: confirmed?.snapshot ?? null, checkedAt: confirmed?.checkedAt ?? null,
    busy, failure, failureCode, failureDetail, queue, pending, statementImported, run, switchIdentity, previewStatement,
  };
}
