import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useCallback, useEffect, useState } from "react";
import { Platform, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { AccessCodeForm } from "@/components/AccessCodeForm";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { ScreenHeader } from "@/components/ScreenHeader";
import { clay, colors, fonts, radius } from "@/constants/theme";
import { SUBSCRIPTIONS_ENABLED } from "@/data/plans";
import { displayName, useAppAuth } from "@/lib/auth";
import { requestLinkCode, syncFamily, unlinkParent } from "@/lib/family";
import { playSound } from "@/lib/sound";
import { useFamilyStore } from "@/store/familyStore";
import { tr } from "@/i18n/ui";

// Родители следят за учёбой в Telegram. Ребёнок отправляет родителю ссылку t.me/<бот>?start=<код>;
// родитель открывает её на своём телефоне, жмёт «Старт» — и бот привязывается к семье (код можно
// и просто прислать боту). Отчёты, уроки, запросы на вывод с кнопками «Одобрить / Не сейчас» —
// всё приходит туда. Бот на телефоне ребёнка не открываем: подключиться должен родитель.

// A function, not a constant: tr() must run during render (the language can change).
const gets = (): { icon: keyof typeof Ionicons.glyphMap; text: string }[] => [
  { icon: "book-outline", text: tr("Каждый пройденный урок и тест") },
  { icon: "cash-outline", text: tr("Запросы на вывод Спарков — одобрение одной кнопкой") },
  { icon: "bar-chart-outline", text: tr("Отчёт за неделю каждое воскресенье") },
  { icon: "heart-outline", text: tr("Твои победы из «Показать родителю»") },
];

type Code = { code: string; bot: string | null; expiresAt: string };

const linkOf = (code: Code | null) => (code?.bot ? `https://t.me/${code.bot}?start=${code.code}` : null);

const messageFor = (link: string) =>
  `${tr("Привет! Подключись к моей учёбе в Sparky: открой ссылку в Telegram и нажми «Старт» — будешь получать мои уроки, тесты и отчёт за неделю.")}\n${link}`;

export default function ParentScreen() {
  const { user } = useAppAuth();
  const parent = useFamilyStore((s) => s.parent);
  const [code, setCode] = useState<Code | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notReady, setNotReady] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const link = linkOf(code);

  const newCode = useCallback(async () => {
    setError(null);
    try {
      setCode(await requestLinkCode(displayName(user)));
    } catch (e) {
      setError(e instanceof Error ? e.message : tr("Не получилось получить код."));
    }
  }, [user]);

  // Сначала узнаём статус; код просим, только если родитель ещё не подключён
  useEffect(() => {
    let alive = true;
    void syncFamily()
      .then((s) => {
        if (!alive) return;
        if (!s.configured) setNotReady(true);
        else if (!s.linked) void newCode();
      })
      .catch(() => alive && setError(tr("Нет связи с сервером. Проверь интернет.")));
    return () => {
      alive = false;
    };
  }, [newCode]);

  // Пока код на экране — проверяем каждые 3 секунды, не ввёл ли его родитель
  useEffect(() => {
    if (!code || parent.linked) return;
    const timer = setInterval(() => {
      void syncFamily().then((s) => {
        if (s.linked) playSound("unlock");
      });
    }, 3000);
    return () => clearInterval(timer);
  }, [code, parent.linked]);

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(null), 2600);
  };
  const copyLink = async () => {
    if (!link) return;
    await Clipboard.setStringAsync(link);
    flash(tr("Ссылка скопирована — отправь её маме или папе."));
  };
  // Системное «Поделиться» (WhatsApp, Telegram, SMS…). Где его нет — в браузере на компьютере —
  // копируем готовое сообщение со ссылкой.
  const shareLink = async () => {
    if (!link) return;
    const message = messageFor(link);
    try {
      if (Platform.OS === "web" && typeof navigator !== "undefined" && !("share" in navigator)) throw new Error("no share");
      await Share.share({ message });
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      await Clipboard.setStringAsync(message);
      flash(tr("Сообщение со ссылкой скопировано — вставь его в чат с родителем."));
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title={tr("Родители")} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {parent.linked ? (
          <Animated.View entering={ZoomIn.duration(260)} style={styles.center}>
            <Mascot size={150} pose="cheer" />
            <AppText variant="h2" align="center">
              {tr("Родитель подключён!")}
            </AppText>
            <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
              {parent.name ? tr("{name} получает твой прогресс в Telegram.", { name: parent.name }) : tr("Родитель получает твой прогресс в Telegram.")}
            </AppText>
          </Animated.View>
        ) : (
          <>
            <View style={styles.center}>
              <Mascot size={150} pose="telegram" />
              <AppText variant="h2" align="center">
                {tr("Покажи прогресс родителям")}
              </AppText>
              <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
                {tr("Отправь ссылку маме или папе. Они откроют её на своём телефоне — и Telegram подключит их к твоей учёбе.")}
              </AppText>
            </View>

            {notReady ? (
              <View style={styles.note}>
                <Ionicons name="time-outline" size={22} color={colors.primaryDark} />
                <AppText variant="body" style={styles.flex}>
                  {tr("Связь с родителями скоро заработает. Загляни чуть позже!")}
                </AppText>
              </View>
            ) : (
              <View style={styles.codeCard}>
                <AppText variant="caption" weight="extrabold" color={colors.textSecondary}>
                  {tr("Код для родителя")}
                </AppText>
                {code ? (
                  <Animated.View entering={FadeIn.duration(200)}>
                    <Text style={styles.code} selectable accessibilityLabel={tr("Код {code}", { code: code.code.split("").join(" ") })}>
                      {code.code.slice(0, 3)} {code.code.slice(3)}
                    </Text>
                  </Animated.View>
                ) : (
                  <Text style={[styles.code, styles.codeWait]}>··· ···</Text>
                )}
                <AppText variant="bodySm" color={colors.textSecondary} align="center">
                  {error ?? tr("Ссылка действует сутки. Как только родитель подключится, здесь появится галочка.")}
                </AppText>
                <View style={styles.actions}>
                  <Button title={tr("Отправить ссылку родителю")} icon="share-social" iconPosition="left" onPress={shareLink} disabled={!link} />
                  <Button title={tr("Скопировать ссылку")} icon="link" iconPosition="left" variant="outline" onPress={copyLink} disabled={!link} />
                  {error && <Button title={tr("Получить новый код")} variant="secondary" onPress={newCode} />}
                </View>
                {notice && (
                  <Animated.View entering={FadeIn.duration(160)} style={styles.notice} accessibilityLiveRegion="polite">
                    <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                    <AppText variant="bodySm" weight="bold" style={styles.flex}>
                      {notice}
                    </AppText>
                  </Animated.View>
                )}
                {code?.bot && (
                  <AppText variant="caption" color={colors.textSecondary} align="center">
                    {tr("Или родитель сам находит в Telegram бота @{bot} и отправляет ему этот код.", { bot: code.bot })}
                  </AppText>
                )}
              </View>
            )}
          </>
        )}

        <View style={styles.list}>
          <AppText variant="h4" weight="extrabold">
            {tr("Что приходит родителю")}
          </AppText>
          {gets().map((g) => (
            <View key={g.text} style={styles.item}>
              <View style={styles.itemIcon}>
                <Ionicons name={g.icon} size={20} color={colors.primaryDark} />
              </View>
              <AppText variant="body" style={styles.flex}>
                {g.text}
              </AppText>
            </View>
          ))}
        </View>

        {parent.linked && <Button title={tr("Отключить родителя")} variant="outline" onPress={() => void unlinkParent().then(newCode)} />}

        {SUBSCRIPTIONS_ENABLED && (
          <View style={styles.list}>
            <AppText variant="h4" weight="extrabold">
              {tr("Код доступа к тарифу")}
            </AppText>
            <AccessCodeForm />
          </View>
        )}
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
  },
  flex: {
    flex: 1,
  },
  note: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: radius.xl,
    backgroundColor: colors.primaryTint,
  },
  codeCard: {
    alignItems: "center",
    gap: 10,
    padding: 20,
    borderRadius: radius.xxl,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.primaryBorder,
    ...clay.card,
  },
  code: {
    fontFamily: fonts.monoBold,
    fontSize: 44,
    lineHeight: 54,
    letterSpacing: 4,
    color: colors.text,
  },
  codeWait: {
    color: colors.textMuted,
  },
  actions: {
    alignSelf: "stretch",
    gap: 12,
    marginTop: 6,
  },
  notice: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.greenSoft,
  },
  list: {
    gap: 12,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primaryTint,
  },
});
