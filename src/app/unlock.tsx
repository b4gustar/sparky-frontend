import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useState } from "react";
import { Platform, ScrollView, Share, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { AccessCodeForm } from "@/components/AccessCodeForm";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { ScreenHeader } from "@/components/ScreenHeader";
import { colors, radius } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import { FREE_AVATARS, FREE_LESSONS, FREE_MENTOR_QUESTIONS, useFullAccess } from "@/lib/access";
import { useAppAuth } from "@/lib/auth";
import { askParentToUnlock } from "@/lib/family";
import { playSound } from "@/lib/sound";
import { useFamilyStore } from "@/store/familyStore";

// «Как открыть полный доступ» (src/lib/access.ts). The child never sees prices: a parent leaves a
// request (promo.sparky.plus), the manager grants access to the account's email in the admin panel,
// and the app opens everything on the next sync. With a linked parent the request goes to their
// Telegram (family+api, action "unlock"); otherwise the child shares a message with the link.

const PROMO_URL = "https://promo.sparky.plus";

// A function, not a constant: tr() must run during render (the language can change).
const perks = (): { icon: keyof typeof Ionicons.glyphMap; text: string }[] => [
  { icon: "library-outline", text: tr("Все курсы: Python, игры, Telegram-боты, сайты, ИИ, дизайн") },
  { icon: "trophy-outline", text: tr("Тесты, проекты и сертификаты") },
  { icon: "chatbubbles-outline", text: tr("Sparky отвечает на вопросы без ограничений") },
  { icon: "paw-outline", text: tr("Все коты для аватара") },
  { icon: "cash-outline", text: tr("Вывод Спарков в тенге") },
];

export default function UnlockScreen() {
  const full = useFullAccess();
  const parent = useFamilyStore((s) => s.parent);
  const { user, mode } = useAppAuth();
  const email = mode === "clerk" ? (user?.email ?? null) : null;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const askInTelegram = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await askParentToUnlock(email);
      playSound("pop");
      setNotice({
        ok: true,
        text: result === "again" ? tr("Родитель уже получил твою просьбу — дай ему время ответить.") : tr("Отправили! Родитель получит сообщение в Telegram."),
      });
    } catch (e) {
      setNotice({ ok: false, text: e instanceof Error ? e.message : tr("Не получилось отправить родителю.") });
    } finally {
      setBusy(false);
    }
  };

  // System «Поделиться» (WhatsApp, Telegram, SMS…); where there is none — a desktop browser — copy the message.
  const share = async () => {
    const message = [
      tr("Привет! Я хочу учиться в Sparky дальше: бесплатные уроки уже пройдены. Открой мне, пожалуйста, полный доступ — оставь заявку тут:"),
      PROMO_URL,
      email ? tr("Почта моего аккаунта: {email}", { email }) : "",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      if (Platform.OS === "web" && typeof navigator !== "undefined" && !("share" in navigator)) throw new Error("no share");
      await Share.share({ message });
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      await Clipboard.setStringAsync(message);
      setNotice({ ok: true, text: tr("Сообщение скопировано — вставь его в чат с родителем.") });
    }
  };

  if (full) {
    return (
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <ScreenHeader title={tr("Полный доступ")} fallback="/(tabs)" />
        <View style={styles.center}>
          <Mascot size={150} pose="cheer" />
          <AppText variant="h2" align="center">
            {tr("У тебя полный доступ!")}
          </AppText>
          <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
            {tr("Открыты все курсы, тесты, проекты и наставник без ограничений.")}
          </AppText>
          <Button title={tr("Учиться дальше")} icon="arrow-forward" onPress={() => router.replace("/(tabs)")} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title={tr("Полный доступ")} fallback="/(tabs)" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.center}>
          <Mascot size={140} pose="coin" />
          <AppText variant="h2" align="center">
            {tr("Открой всё в Sparky")}
          </AppText>
          <AppText variant="body" align="center" color={colors.textSecondary}>
            {tr("Бесплатно — {lessons} первых урока Python, {cats} котов и {questions} вопросов Sparky. Полный доступ открывает родитель.", {
              lessons: FREE_LESSONS,
              cats: FREE_AVATARS,
              questions: FREE_MENTOR_QUESTIONS,
            })}
          </AppText>
        </View>

        <View style={styles.card}>
          {perks().map((p) => (
            <View key={p.icon} style={styles.perk}>
              <View style={styles.perkIcon}>
                <Ionicons name={p.icon} size={18} color={colors.primaryDark} />
              </View>
              <AppText variant="body" weight="bold" style={styles.flex}>
                {p.text}
              </AppText>
            </View>
          ))}
        </View>

        <View style={styles.actions}>
          {parent.linked ? (
            <Button title={tr("Попросить родителя в Telegram")} icon="paper-plane" onPress={askInTelegram} loading={busy} testID="unlock-ask-parent" />
          ) : (
            <>
              <Button title={tr("Попросить родителя")} icon="share-social" onPress={share} testID="unlock-share" />
              <Button title={tr("Подключить родителя")} variant="secondary" icon="link" onPress={() => router.push("/parent")} />
            </>
          )}
          {notice && (
            <Animated.View entering={FadeIn.duration(200)} style={[styles.notice, !notice.ok && styles.noticeError]}>
              <AppText variant="bodySm" weight="bold" color={notice.ok ? colors.success : colors.error}>
                {notice.text}
              </AppText>
            </Animated.View>
          )}
          <AppText variant="caption" align="center" color={colors.textSecondary}>
            {email
              ? tr("Доступ откроют на почту твоего аккаунта {email} — тогда всё откроется само.", { email })
              : tr("Доступ открывают на почту аккаунта Sparky — войди в аккаунт, чтобы он открылся.")}
          </AppText>
        </View>

        <View style={styles.code}>
          <AppText variant="h4" weight="extrabold">
            {tr("Есть код доступа?")}
          </AppText>
          <AccessCodeForm />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
    gap: 20,
  },
  center: {
    alignItems: "center",
    gap: 8,
    padding: 20,
  },
  flex: {
    flex: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.border,
    padding: 16,
    gap: 12,
  },
  perk: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  perkIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryTint,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: {
    gap: 10,
  },
  notice: {
    backgroundColor: colors.greenSoft,
    borderRadius: radius.md,
    padding: 12,
  },
  noticeError: {
    backgroundColor: colors.errorSoft,
  },
  code: {
    gap: 10,
  },
});
