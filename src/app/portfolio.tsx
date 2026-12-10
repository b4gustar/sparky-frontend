import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, Share, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CourseBadge } from "@/components/CourseBadge";
import { Mascot } from "@/components/illustrations/Mascot";
import { FullAccessLock } from "@/components/FullAccessLock";
import { LockedFeature } from "@/components/LockedFeature";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SparksAmount } from "@/components/SparksAmount";
import { TextField } from "@/components/TextField";
import { colors, radius, shadows } from "@/constants/theme";
import { getCourse } from "@/data";
import { planIncludes } from "@/data/plans";
import { useFullAccess } from "@/lib/access";
import { displayName, useAppAuth } from "@/lib/auth";
import { usePlan } from "@/store/familyStore";
import { PortfolioItem, usePortfolioStore } from "@/store/portfolioStore";
import { useWalletStore } from "@/store/walletStore";
import { KEYBOARD_GAP } from "@/lib/keyboard";
import { formatUiDate, tr, trPlural } from "@/i18n/ui";

function formatDate(iso: string): string {
  return formatUiDate(iso, { year: true });
}

function ItemCard({ item, onRemove }: { item: PortfolioItem; onRemove: () => void }) {
  const course = getCourse(item.courseId);
  return (
    <View style={styles.item}>
      <View style={styles.itemHead}>
        {course ? (
          <CourseBadge course={course} size={40} />
        ) : (
          <View style={styles.ownBadge}>
            <Ionicons name="star" size={20} color={colors.onPrimary} />
          </View>
        )}
        <View style={styles.flex}>
          <AppText variant="body" weight="extrabold">
            {tr(item.title)}
          </AppText>
          <AppText variant="caption">
            {item.projectId ? tr("Проект курса") : tr("Мой проект")} · {formatDate(item.createdAt)}
          </AppText>
        </View>
        {item.sparks > 0 && <SparksAmount value={item.sparks} size={12} signed color={colors.primaryDark} />}
      </View>
      <AppText variant="body" color={colors.textSecondary}>
        {tr(item.description)}
      </AppText>
      <View style={styles.itemActions}>
        {item.link && (
          <Pressable onPress={() => item.link && Linking.openURL(item.link)} style={styles.link} hitSlop={6}>
            <Ionicons name="open-outline" size={16} color={colors.primaryDark} />
            <AppText variant="bodySm" weight="bold" color={colors.primaryDark} numberOfLines={1}>
              {tr("Открыть проект")}
            </AppText>
          </Pressable>
        )}
        {!item.projectId && (
          <Pressable onPress={onRemove} hitSlop={6} style={styles.link}>
            <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
            <AppText variant="bodySm" color={colors.textMuted}>
              {tr("Удалить")}
            </AppText>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export default function PortfolioScreen() {
  const { user } = useAppAuth();
  const plan = usePlan();
  const full = useFullAccess();
  const items = usePortfolioStore((s) => s.items);
  const add = usePortfolioStore((s) => s.add);
  const remove = usePortfolioStore((s) => s.remove);
  const accessory = useWalletStore((s) => s.accessory);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [link, setLink] = useState("");
  const [removing, setRemoving] = useState<PortfolioItem | null>(null);

  const available = full && planIncludes(plan, "standard");
  const name = displayName(user);

  const save = () => {
    add({
      title: title.trim(),
      description: description.trim(),
      link: link.trim() || null,
      courseId: null,
      projectId: null,
      sparks: 0,
    });
    setTitle("");
    setDescription("");
    setLink("");
    setAdding(false);
  };

  const share = () => {
    const list = items.map((i) => `• ${tr(i.title)}${i.link ? ` — ${i.link}` : ""}`).join("\n");
    Share.share({ message: `${tr("Портфолио {name} в Sparky:", { name })}\n${list}` }).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader
        title={tr("Портфолио")}
        right={
          items.length > 0 ? (
            <Pressable onPress={share} hitSlop={8} accessibilityLabel={tr("Поделиться")}>
              <Ionicons name="share-outline" size={24} color={colors.text} />
            </Pressable>
          ) : null
        }
      />
      <KeyboardAwareScrollView style={styles.flex} contentContainerStyle={styles.scroll} bottomOffset={KEYBOARD_GAP} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.intro}>
          <Mascot size={86} skin={accessory} />
          <View style={styles.flex}>
            <AppText variant="h3">{tr("Мои проекты")}</AppText>
            <AppText variant="body" color={colors.textSecondary}>
              {items.length > 0
                ? tr("{n} {projects} — покажи родителям и друзьям!", { n: items.length, projects: trPlural(items.length, ["проект", "проекта", "проектов"]) })
                : tr("Здесь соберутся твои игры, сайты и дизайны.")}
            </AppText>
          </View>
        </View>

        {!full ? (
          <FullAccessLock
            title={tr("Портфолио проектов")}
            text={tr("Портфолио — в полном доступе. Собирай свои игры, сайты и дизайны в одном месте.")}
            from="/portfolio"
          />
        ) : !available ? (
          <LockedFeature
            plan="standard"
            title={tr("Портфолио проектов")}
            text={tr("Собирай свои игры, сайты и дизайны в одном месте — их увидят родители в своём кабинете.")}
          />
        ) : (
          <>
            {adding ? (
              <View style={styles.form}>
                <TextField label={tr("Название")} placeholder={tr("Например, «Игра про космос»")} value={title} onChangeText={setTitle} />
                <TextField
                  label={tr("Описание")}
                  placeholder={tr("Что ты сделал и чему научился")}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                />
                <TextField
                  label={tr("Ссылка (если есть)")}
                  placeholder="https://…"
                  value={link}
                  onChangeText={setLink}
                  autoCapitalize="none"
                  keyboardType="url"
                />
                <View style={styles.row}>
                  <Button title={tr("Отмена")} variant="outline" style={styles.flex} onPress={() => setAdding(false)} />
                  <Button
                    title={tr("Сохранить")}
                    style={styles.flex}
                    disabled={title.trim().length < 2 || description.trim().length < 5}
                    onPress={save}
                  />
                </View>
              </View>
            ) : (
              <Button title={tr("Добавить свой проект")} icon="add" iconPosition="left" variant="secondary" onPress={() => setAdding(true)} />
            )}

            {items.map((item) => (
              <ItemCard key={item.id} item={item} onRemove={() => setRemoving(item)} />
            ))}

            {items.length === 0 && !adding && (
              <View style={styles.empty}>
                <AppText variant="body" align="center" color={colors.textSecondary}>
                  {tr("Выполни проект из курса — он появится здесь и принесёт Спарки.")}
                </AppText>
                <Button title={tr("К проектам курса")} size="sm" onPress={() => router.navigate("/(tabs)")} />
              </View>
            )}
          </>
        )}

        <Pressable onPress={() => router.push("/about")} style={({ pressed }) => [styles.pride, pressed && styles.pressed]}>
          <View style={styles.flex}>
            <AppText variant="caption" weight="extrabold" color={colors.primary}>
              {tr("ГОРДОСТЬ SPARKY")}
            </AppText>
            <AppText variant="h4" weight="extrabold" color={colors.white}>
              {tr("Проекты выпускников")}
            </AppText>
            <AppText variant="bodySm" color="rgba(255,255,255,0.7)">
              {tr("3D-шутер в 11 лет, сайт для ювелирного бренда, победа на олимпиаде")}
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={22} color={colors.primary} />
        </Pressable>
      </KeyboardAwareScrollView>

      <ConfirmDialog
        visible={removing !== null}
        title={tr("Удалить проект?")}
        message={removing ? tr("«{title}» пропадёт из портфолио.", { title: tr(removing.title) }) : ""}
        confirmLabel={tr("Удалить")}
        destructive
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) remove(removing.id);
          setRemoving(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 14,
  },
  intro: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  form: {
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 14,
  },
  item: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 10,
    ...shadows.soft,
  },
  itemHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  ownBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  itemActions: {
    flexDirection: "row",
    gap: 18,
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  empty: {
    alignItems: "center",
    gap: 12,
    padding: 20,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.border,
  },
  pride: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.dark,
    borderRadius: radius.xl,
    padding: 18,
    marginTop: 6,
  },
  pressed: {
    opacity: 0.9,
  },
});
