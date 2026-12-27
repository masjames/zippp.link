import { Text, View } from "react-native";
import { Choice, Tap, TextField, Button as UiButton } from "../../ui";
import { money } from "../model";
import { styles } from "../styles";
import { useDemo } from "../store";
import { useSpaces } from "../use-spaces";

const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [name, value]) => out.replaceAll(`{${name}}`, String(value)), text);

export function SpacesScreen() {
  const { language, t } = useDemo();
  const s = useSpaces(t);
  const detail = s.detail;
  const isOwner = detail?.role === "owner";
  const role = (value: "owner" | "member") => t(value === "owner" ? "app.space.role.owner" : "app.space.role.member");
  return <>
    <Text style={styles.body}>{t("app.space.subtitle")}</Text>
    <View style={styles.cycleCard}>
      <Text style={styles.sectionTitle}>{t("app.space.create.title")}</Text>
      <TextField label={t("app.space.create.name")} value={s.createName} onChangeText={s.setCreateName} maxLength={80} placeholder={t("app.space.create.placeholder")} />
      <UiButton label={t(s.creating ? "app.space.create.busy" : "app.space.create.button")} disabled={s.creating} onPress={s.createSpace} />
    </View>
    {s.listError ? <>
      <Text accessibilityRole="alert" style={styles.errorText}>{t("app.space.error")}</Text>
      <UiButton variant="secondary" label={t("app.bad.retry")} onPress={s.retry} />
    </> : s.spaces === null ? <Text style={styles.body}>{t("app.space.loading")}</Text>
      : s.spaces.length === 0 ? <Text style={styles.body}>{t("app.space.empty")}</Text>
      : <View>{s.spaces.map((space) => (
        <Tap key={space.id} label={space.display_name} testID={`space-${space.id}`} selected={s.selectedId === space.id} onPress={() => s.select(space.id)} style={[styles.row, s.selectedId === space.id && styles.rowSelected]}>
          <View style={styles.transactionInfo}>
            <Text numberOfLines={1} style={styles.transactionName}>{space.display_name}</Text>
            <Text style={styles.rowMeta}>{fill(t("app.space.members.count"), { count: space.member_count })}</Text>
          </View>
          <Text style={styles.rowMeta}>{role(space.role)}</Text>
        </Tap>
      ))}</View>}
    {s.detailLoading ? <Text style={styles.body}>{t("app.space.loading")}</Text>
      : s.detailError ? <Text accessibilityRole="alert" style={styles.errorText}>{t("app.space.error")}</Text>
      : detail ? <View style={styles.cycleCard}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{detail.display_name} · {role(detail.role)}</Text>
        <Text style={styles.fieldLabel}>{t("app.space.members.title")}</Text>
        {detail.members.map((member) => (
          <View key={member.user_id} style={styles.row}>
            <View style={styles.transactionInfo}>
              <Text numberOfLines={1} style={styles.transactionName}>{member.email || t("app.space.memberUnknown")}{member.user_id === detail.viewer_user_id ? ` (${t("app.space.members.you")})` : ""}</Text>
              <Text style={styles.rowMeta}>{role(member.role)}</Text>
            </View>
            {isOwner && member.role !== "owner" && member.user_id !== detail.viewer_user_id
              ? <UiButton variant="secondary" label={t("app.space.remove.button")} testID={`remove-${member.user_id}`} disabled={s.actionBusy} onPress={() => s.removeMember(member.user_id)} /> : null}
          </View>
        ))}
        <Text style={styles.fieldLabel}>{t("app.space.items.title")}</Text>
        {!s.items.length ? <Text style={styles.body}>{t("app.space.items.empty")}</Text> : s.items.map((item) => (
          <View key={item.id} style={styles.row}>
            <View style={styles.transactionInfo}>
              <Text numberOfLines={1} style={styles.transactionName}>{item.name}</Text>
              <Text style={styles.rowMeta}>{item.kind === "goal"
                ? fill(t("app.space.items.goalProgress"), { progress: money(item.progress ?? 0, language), target: money(item.amount, language) })
                : fill(t("app.space.items.value"), { amount: money(item.amount, language) })}</Text>
              {item.note ? <Text style={styles.rowMeta}>{item.note}</Text> : null}
            </View>
            <View style={styles.transactionEnd}>
              <UiButton variant="secondary" label={t("app.space.items.edit")} testID={`edit-item-${item.id}`} disabled={s.itemBusy} onPress={() => s.editItem(item)} />
              <UiButton variant="secondary" label={t("app.space.items.archive")} testID={`archive-item-${item.id}`} disabled={s.itemBusy} onPress={() => s.archiveItem(item.id)} />
            </View>
          </View>
        ))}
        <View style={styles.choices}>{(["asset", "goal"] as const).map((kind) =>
          <Choice key={kind} label={t(kind === "asset" ? "app.space.items.asset" : "app.space.items.goal")} selected={s.itemKind === kind} onPress={() => s.setItemKind(kind)} />)}</View>
        <TextField label={t("app.space.items.name")} value={s.itemName} onChangeText={s.setItemName} maxLength={80} />
        <TextField label={t(s.itemKind === "goal" ? "app.space.items.target" : "app.space.items.amount")} value={s.itemAmount} onChangeText={s.setItemAmount} keyboard="number" />
        {s.itemKind === "goal" ? <TextField label={t("app.space.items.progress")} value={s.itemProgress} onChangeText={s.setItemProgress} keyboard="number" /> : null}
        <TextField label={t("app.space.items.note")} value={s.itemNote} onChangeText={s.setItemNote} maxLength={280} />
        <UiButton label={t(s.itemEditingId ? "app.space.items.save" : "app.space.items.add")} disabled={s.itemBusy} onPress={s.saveItem} />
        {s.itemEditingId ? <UiButton variant="secondary" label={t("app.space.items.cancel")} onPress={s.resetItemForm} /> : null}
        {s.itemError ? <Text accessibilityRole="alert" style={styles.errorText}>{s.itemError}</Text> : null}
        {isOwner ? <>
          <Text style={styles.fieldLabel}>{t("app.space.invite.title")}</Text>
          <TextField label={t("app.space.invite.emailLabel")} value={s.inviteEmail} onChangeText={s.setInviteEmail} placeholder={t("app.space.invite.emailPlaceholder")} />
          <UiButton variant="secondary" label={t(s.inviting ? "app.space.invite.busy" : "app.space.invite.button")} disabled={s.inviting} onPress={s.invite} />
          {s.inviteNotice ? <Text style={styles.body}>{s.inviteNotice}</Text> : null}
          {s.inviteLink ? <>
            <Text style={styles.fieldLabel}>{t("app.space.invite.link")}</Text>
            <Text selectable style={styles.body}>{s.inviteLink}</Text>
            <UiButton variant="secondary" label={t(s.copied ? "app.space.invite.copied" : "app.space.invite.copy")} onPress={s.copyLink} />
          </> : null}
        </> : <UiButton variant="secondary" label={t("app.space.leave.button")} disabled={s.actionBusy} onPress={s.leave} />}
      </View> : null}
    {s.actionError ? <Text accessibilityRole="alert" style={styles.errorText}>{s.actionError}</Text> : null}
  </>;
}
