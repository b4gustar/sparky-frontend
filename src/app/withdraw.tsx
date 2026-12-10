import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { FullAccessLock } from "@/components/FullAccessLock";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { SparkCoin } from "@/components/illustrations/Rewards";
import { ScreenHeader } from "@/components/ScreenHeader";
import { TextField } from "@/components/TextField";
import { colors, fonts, radius } from "@/constants/theme";
import { useFullAccess } from "@/lib/access";
import { formatNumber, formatSparks, formatTenge, MIN_WITHDRAWAL } from "@/lib/sparks";
import { sendWithdrawal } from "@/lib/family";
import { playSound } from "@/lib/sound";
import { useFamilyStore } from "@/store/familyStore";
import { useWalletStore, WithdrawalStatus } from "@/store/walletStore";
import { KEYBOARD_GAP } from "@/lib/keyboard";
import { formatUiDate, tr } from "@/i18n/ui";

// A function, not a constant: tr() must run during render (the language can change).
const status = (s: WithdrawalStatus): { label: string; color: string } =>
  ({
    pending: { label: tr("Ждёт родителя"), color: colors.primaryDark },
    approved: { label: tr("Одобрено"), color: colors.success },
    declined: { label: tr("Отклонено"), color: colors.error },
  })[s];

export default function WithdrawScreen() {
  const balance = useWalletStore((s) => s.balance);
  const withdrawals = useWalletStore((s) => s.withdrawals);
  const requestWithdrawal = useWalletStore((s) => s.requestWithdrawal);
  const decideWithdrawal = useWalletStore((s) => s.decideWithdrawal);
  const linked = useFamilyStore((s) => s.parent.linked);
  const full = useFullAccess();
  const [value, setValue] = useState("");
  const [sent, setSent] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amount = Number(value.replace(/\D/g, ""));
  const valid = amount >= MIN_WITHDRAWAL && amount <= balance;
  const quick = [MIN_WITHDRAWAL, 7500, 10000].filter((q) => q <= balance);

  // Спарки держим сразу; если запрос не дошёл до родителя — возвращаем
  const submit = async () => {
    if (!valid || sending) return;
    const request = requestWithdrawal(amount);
    if (!request) return;
    setSending(true);
    setError(null);
    try {
      await sendWithdrawal(request.id, amount);
      playSound("coin");
      setSent(amount);
      setValue("");
    } catch (e) {
      decideWithdrawal(request.id, false);
      setError(e instanceof Error ? e.message : tr("Не получилось отправить запрос."));
    } finally {
      setSending(false);
    }
  };

  if (sent !== null) {
    return (
      <SafeAreaView style={[styles.safe, styles.center]}>
        <Mascot size={150} pose="coin" />
        <AppText variant="h2" align="center">
          {tr("Запрос отправлен!")}
        </AppText>
        <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
          {tr("Родителю пришло сообщение в Telegram. Когда он нажмёт «Одобрить», {sum} переведут тебе. Ты заработал их сам — это круто! 💪", { sum: formatTenge(sent) })}
        </AppText>
        <View style={styles.actions}>
          <Button title={tr("Готово")} onPress={() => router.back()} />

        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title={tr("Вывод в тенге")} fallback="/(tabs)/sparks" />
      <KeyboardAwareScrollView style={styles.flex} contentContainerStyle={styles.scroll} bottomOffset={KEYBOARD_GAP} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.balance}>
          <SparkCoin size={44} />
          <View>
            <AppText variant="caption">{tr("Можно вывести")}</AppText>
            <Text style={styles.balanceValue}>{formatNumber(balance)}</Text>
          </View>
          <View style={styles.rate}>
            <AppText variant="caption" weight="extrabold" color={colors.onPrimary}>
              {tr("1 Спарк = 1 ₸")}
            </AppText>
          </View>
        </View>

        {!full ? (
          <FullAccessLock
            title={tr("Вывод Спарков в тенге")}
            text={tr("Вывод — в полном доступе. Копи Спарки: когда родитель откроет доступ, их можно будет вывести.")}
            from="/withdraw"
          />
        ) : !linked ? (
          <View style={styles.info}>
            <Ionicons name="paper-plane-outline" size={22} color={colors.primaryDark} />
            <View style={[styles.flex, styles.gap]}>
              <AppText variant="body">{tr("Вывод одобряет родитель в Telegram. Сначала подключи его — это одна минута.")}</AppText>
              <Button title={tr("Подключить родителя")} size="sm" onPress={() => router.push("/parent")} />
            </View>
          </View>
        ) : balance < MIN_WITHDRAWAL ? (
          <View style={styles.info}>
            <Ionicons name="hourglass-outline" size={22} color={colors.primaryDark} />
            <AppText variant="body" style={styles.flex}>
              {tr("Вывести можно от {min}. Осталось накопить {left} — учись каждый день, и всё получится!", { min: formatSparks(MIN_WITHDRAWAL), left: formatNumber(MIN_WITHDRAWAL - balance) })}
            </AppText>
          </View>
        ) : (
          <>
            <TextField
              label={tr("Сколько вывести")}
              placeholder={tr("от {n}", { n: formatNumber(MIN_WITHDRAWAL) })}
              value={value}
              onChangeText={setValue}
              keyboardType="number-pad"
              testID="withdraw-amount"
            />
            <View style={styles.chips}>
              {quick.map((q) => (
                <Pressable key={q} onPress={() => setValue(String(q))} style={styles.chip}>
                  <AppText variant="bodySm" weight="bold">
                    {formatNumber(q)}
                  </AppText>
                </Pressable>
              ))}
              <Pressable onPress={() => setValue(String(balance))} style={styles.chip}>
                <AppText variant="bodySm" weight="bold">
                  {tr("Всё")}
                </AppText>
              </Pressable>
            </View>
            {amount > balance && (
              <AppText variant="bodySm" color={colors.error}>
                {tr("Столько Спарков пока нет")}
              </AppText>
            )}
            <View style={styles.info}>
              <Ionicons name="shield-checkmark-outline" size={22} color={colors.primaryDark} />
              <AppText variant="bodySm" style={styles.flex}>
                {tr("Родителю придёт сообщение в Telegram с кнопкой «Одобрить». Если он откажет — Спарки вернутся.")}
              </AppText>
            </View>
            {error && (
              <AppText variant="bodySm" color={colors.error}>
                {error}
              </AppText>
            )}
            <Button title={valid ? tr("Вывести {sum}", { sum: formatTenge(amount) }) : tr("Вывести")} disabled={!valid} loading={sending} onPress={() => void submit()} testID="withdraw-submit" />
          </>
        )}

        {withdrawals.length > 0 && (
          <View style={styles.list}>
            <AppText variant="h4" weight="extrabold">
              {tr("Мои выводы")}
            </AppText>
            {withdrawals.map((w) => (
              <View key={w.id} style={styles.item}>
                <View style={styles.flex}>
                  <AppText variant="body" weight="bold">
                    {formatTenge(w.amount)}
                  </AppText>
                  <AppText variant="caption">
                    {formatUiDate(w.createdAt)}
                  </AppText>
                </View>
                <AppText variant="bodySm" weight="bold" color={status(w.status).color}>
                  {status(w.status).label}
                </AppText>
              </View>
            ))}
          </View>
        )}
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
  },
  actions: {
    alignSelf: "stretch",
    gap: 10,
    marginTop: 12,
  },
  flex: {
    flex: 1,
  },
  gap: {
    gap: 10,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 14,
  },
  balance: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 16,
  },
  balanceValue: {
    fontFamily: fonts.black,
    fontSize: 30,
    lineHeight: 36,
    color: colors.text,
  },
  rate: {
    marginLeft: "auto",
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  info: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.primaryTint,
    borderRadius: radius.lg,
    padding: 14,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  list: {
    gap: 10,
    marginTop: 8,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 10,
  },
});
