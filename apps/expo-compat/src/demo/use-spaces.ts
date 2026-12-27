import { useCallback, useEffect, useState } from "react";
import { Alert, Platform } from "react-native";
import { ledgerBaseUrl } from "../connected-session";
import { spaceClient, type SpaceDetail, type SpaceItem, type SpaceSummary } from "../space-client";

/** Asks before removing someone or leaving. Web uses the browser dialog; native an alert. */
function confirmAction(message: string, confirmLabel: string, cancelLabel: string): Promise<boolean> {
  if (Platform.OS === "web") return Promise.resolve(typeof window !== "undefined" && window.confirm(message));
  return new Promise((resolve) => Alert.alert(message, undefined, [
    { text: cancelLabel, style: "cancel", onPress: () => resolve(false) },
    { text: confirmLabel, style: "destructive", onPress: () => resolve(true) },
  ], { cancelable: true, onDismiss: () => resolve(false) }));
}

function inviteUrl(path: string): string {
  const base = Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : ledgerBaseUrl.replace(/\/api\/ledger$/, "");
  const url = new URL(path, base);
  url.pathname = "/rn/join";
  return url.toString();
}

/** Shared Spaces: list, create, members, shared assets and goals, invites. State lives with the Spaces screen. */
export function useSpaces(t: (key: string) => string) {
  const [spaces, setSpaces] = useState<SpaceSummary[] | null>(null);
  const [listError, setListError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<SpaceDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(false);
  const [createName, setCreateName] = useState("");
  const [creating, setCreating] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [inviteNotice, setInviteNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [items, setItems] = useState<SpaceItem[]>([]);
  const [itemKind, setItemKind] = useState<"asset" | "goal">("asset");
  const [itemName, setItemName] = useState("");
  const [itemAmount, setItemAmount] = useState("");
  const [itemProgress, setItemProgress] = useState("");
  const [itemNote, setItemNote] = useState("");
  const [itemEditingId, setItemEditingId] = useState<string | null>(null);
  const [itemBusy, setItemBusy] = useState(false);
  const [itemError, setItemError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const loadSpaces = useCallback(async () => { const rows = await spaceClient.list(); setSpaces(rows); return rows; }, []);
  const loadDetail = useCallback(async (spaceId: string) => {
    setDetailLoading(true); setDetailError(false);
    try { setDetail(await spaceClient.detail(spaceId)); }
    catch { setDetail(null); setDetailError(true); }
    finally { setDetailLoading(false); }
  }, []);
  const loadItems = useCallback(async (spaceId: string) => setItems(await spaceClient.items(spaceId)), []);

  useEffect(() => {
    let live = true;
    setListError(false); setSpaces(null); setSelectedId(null); setDetail(null);
    spaceClient.list()
      .then((rows) => { if (live) { setSpaces(rows); setSelectedId(rows[0]?.id ?? null); } })
      .catch(() => { if (live) { setListError(true); setSpaces([]); } });
    return () => { live = false; };
  }, [attempt]);

  useEffect(() => {
    if (!selectedId) { setDetail(null); setItems([]); return; }
    setItemEditingId(null); setItemError(null);
    void loadDetail(selectedId);
    void loadItems(selectedId).catch(() => setItems([]));
  }, [selectedId, loadDetail, loadItems]);

  const resetItemForm = () => { setItemEditingId(null); setItemName(""); setItemAmount(""); setItemProgress(""); setItemNote(""); };
  const select = (spaceId: string) => { setSelectedId(spaceId); setInviteLink(null); setInviteNotice(null); };

  const createSpace = async () => {
    setCreating(true); setActionError(null);
    try { const space = await spaceClient.create(createName); setCreateName(""); await loadSpaces(); setSelectedId(space.id); }
    catch { setActionError(t("app.space.error.generic")); }
    finally { setCreating(false); }
  };
  const invite = async () => {
    if (!detail) return;
    setInviting(true); setActionError(null); setInviteLink(null); setInviteNotice(null); setCopied(false);
    try {
      const { path, emailed } = await spaceClient.invite(detail.id, inviteEmail.trim());
      if (!path) throw new Error("REQUEST_FAILED");
      setInviteLink(inviteUrl(path));
      setInviteNotice(t(emailed ? "app.space.invite.sent" : "app.space.invite.shareOnly"));
    } catch (error) {
      setActionError(t(error instanceof Error && error.message === "INVALID_EMAIL" ? "app.space.invite.invalidEmail" : "app.space.error.generic"));
    } finally { setInviting(false); }
  };
  const copyLink = async () => {
    if (!inviteLink || Platform.OS !== "web") return;
    try { await navigator.clipboard.writeText(inviteLink); setCopied(true); } catch { setCopied(false); }
  };
  const removeMember = async (memberId: string) => {
    if (!detail || !await confirmAction(t("app.space.remove.confirm"), t("app.space.remove.button"), t("app.space.items.cancel"))) return;
    setActionBusy(true); setActionError(null);
    try { await spaceClient.removeMember(detail.id, memberId); await loadDetail(detail.id); await loadSpaces(); }
    catch { setActionError(t("app.space.error.generic")); }
    finally { setActionBusy(false); }
  };
  const leave = async () => {
    if (!detail || !await confirmAction(t("app.space.leave.confirm"), t("app.space.leave.button"), t("app.space.items.cancel"))) return;
    setActionBusy(true); setActionError(null);
    try {
      await spaceClient.leave(detail.id);
      setSelectedId(null); setDetail(null);
      const rows = await loadSpaces();
      setSelectedId(rows[0]?.id ?? null);
    } catch (error) {
      setActionError(t(error instanceof Error && error.message === "OWNER_CANNOT_LEAVE" ? "app.space.leave.owner" : "app.space.error.generic"));
    } finally { setActionBusy(false); }
  };
  const saveItem = async () => {
    if (!detail) return;
    const amount = Number(itemAmount.replace(",", "."));
    const progress = Number((itemProgress || "0").replace(",", "."));
    if (!itemName.trim() || !Number.isFinite(amount)) { setItemError(t("app.space.items.error")); return; }
    setItemBusy(true); setItemError(null);
    try {
      await spaceClient.saveItem(detail.id, { kind: itemKind, name: itemName, amount, progress: itemKind === "goal" ? progress : undefined, note: itemNote.trim() || null }, itemEditingId ?? undefined);
      resetItemForm();
      await loadItems(detail.id);
    } catch { setItemError(t("app.space.items.error")); }
    finally { setItemBusy(false); }
  };
  const editItem = (item: SpaceItem) => {
    setItemEditingId(item.id); setItemKind(item.kind); setItemName(item.name); setItemAmount(String(item.amount));
    setItemProgress(item.progress === null ? "" : String(item.progress)); setItemNote(item.note ?? "");
  };
  const archiveItem = async (itemId: string) => {
    if (!detail) return;
    setItemBusy(true); setItemError(null);
    try { await spaceClient.archiveItem(detail.id, itemId); if (itemEditingId === itemId) resetItemForm(); await loadItems(detail.id); }
    catch { setItemError(t("app.space.items.error")); }
    finally { setItemBusy(false); }
  };

  return {
    spaces, listError, selectedId, select, detail, detailLoading, detailError, retry: () => setAttempt((n) => n + 1),
    createName, setCreateName, creating, createSpace,
    inviteEmail, setInviteEmail, inviting, invite, inviteLink, inviteNotice, copied, copyLink,
    actionBusy, actionError, removeMember, leave,
    items, itemKind, setItemKind, itemName, setItemName, itemAmount, setItemAmount, itemProgress, setItemProgress,
    itemNote, setItemNote, itemEditingId, itemBusy, itemError, saveItem, editItem, archiveItem, resetItemForm,
  };
}
