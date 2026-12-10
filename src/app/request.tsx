import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { ScreenHeader } from "@/components/ScreenHeader";
import { TextField } from "@/components/TextField";
import { colors, radius } from "@/constants/theme";
import { PLANS, subscriptionTotal, SUBSCRIPTIONS_ENABLED } from "@/data/plans";
import { displayName, useAppAuth } from "@/lib/auth";
import { CALL_TIMES, CallTime, formatPhone, isPhoneComplete, nationalDigits, PaidPlanId, sendLead } from "@/lib/leads";
import { formatTenge } from "@/lib/sparks";
import { recentLead, useFamilyStore } from "@/store/familyStore";
import { KEYBOARD_GAP } from "@/lib/keyboard";
import { formatUiDate, tr } from "@/i18n/ui";

const PAID_PLANS: PaidPlanId[] = ["standard", "pro", "max"];

function Chips<T extends string | number>({
  options,
  value,
  label,
  onChange,
}: {
  options: readonly T[];
  value: T | null;
  label: (option: T) => string;
  onChange: (option: T) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((option) => {
        const active = option === value;
        return (
          <Pressable
            key={String(option)}
            onPress={() => onChange(option)}
            style={[styles.chip, active && styles.chipActive]}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
          >
            <AppText variant="bodySm" weight="bold" color={active ? colors.onPrimary : colors.text}>
              {label(option)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function formatTime(iso: string): string {
  return formatUiDate(iso, { time: true });
}

/** «Оставить заявку»: no payments in the app — the sales team calls back and a manager grants access. */
export default function RequestScreen() {
  // Subscriptions are off (SUBSCRIPTIONS_ENABLED): old links and bookmarks lead home.
  if (!SUBSCRIPTIONS_ENABLED) return <Redirect href="/" />;
  return <RequestForm />;
}

function RequestForm() {
  const params = useLocalSearchParams<{ plan?: string; months?: string }>();
  const { user } = useAppAuth();
  const lead = useFamilyStore((s) => recentLead(s.lead));
  const setLead = useFamilyStore((s) => s.setLead);

  const [plan, setPlan] = useState<PaidPlanId>(PAID_PLANS.find((p) => p === params.plan) ?? "pro");
  const [months, setMonths] = useState<6 | 12>(params.months === "12" ? 12 : 6);
  const [phone, setPhone] = useState("+7 ");
  const [parentName, setParentName] = useState("");
  const [childName, setChildName] = useState(user ? displayName(user) : "");
  const [callTime, setCallTime] = useState<CallTime | null>(null);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const showPrice = months === 6;

  const changePhone = (text: string) =>
    setPhone((prev) => {
      const digits = nationalDigits(text);
      // Deleting a bracket or a dash should delete the digit before it.
      const removed = text.length < prev.length && digits === nationalDigits(prev) ? digits.slice(0, -1) : digits;
      return formatPhone(removed);
    });

  const submit = async () => {
    if (!isPhoneComplete(phone) || sending) return;
    setSending(true);
    setError(null);
    const result = await sendLead({ parentName, phone, childName, plan, months, callTime, comment, seenPrice: showPrice });
    setSending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setLead({ planId: plan, months, createdAt: new Date().toISOString() });
    setSent(true);
  };

  if (sent || lead) {
    const planName = tr(PLANS[lead?.planId ?? plan].name);
    return (
      <SafeAreaView style={styles.safe}>
        <ScreenHeader title={tr("Заявка")} />
        <View style={styles.center}>
          <Mascot size={150} pose={sent ? "cheer" : "laptop"} />
          <AppText variant="h2" align="center">
            {sent ? tr("Заявка принята!") : tr("Заявка уже у менеджера")}
          </AppText>
          <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
            {sent
              ? tr("Менеджер Sparky позвонит или напишет в WhatsApp, выставит счёт за тариф «{plan}» и пришлёт код доступа.", { plan: planName })
              : tr("Тариф «{plan}», {months} мес. Отправлена {time}. Менеджер свяжется с вами в рабочее время.", { plan: planName, months: lead?.months ?? months, time: formatTime(lead?.createdAt ?? "") })}
          </AppText>
          <AppText variant="body" align="center" color={colors.textSecondary}>
            {tr("Код доступа вводится в кабинете родителя.")}
          </AppText>
          <View style={styles.actions}>
            <Button title={tr("Ввести код доступа")} variant="secondary" onPress={() => router.replace("/parent")} />
            <Button title={tr("Готово")} onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title={tr("Заявка на тариф")} />
      <KeyboardAwareScrollView style={styles.flex} contentContainerStyle={styles.scroll} bottomOffset={KEYBOARD_GAP} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.intro}>
          <Mascot size={64} pose="avatar" />
          <AppText variant="body" color={colors.textSecondary} style={styles.flex}>
            {tr("Оплаты в приложении нет. Менеджер Sparky подберёт тариф, выставит счёт и откроет доступ.")}
          </AppText>
        </View>

        <AppText variant="h4" weight="extrabold">
          {tr("Тариф")}
        </AppText>
        <Chips options={PAID_PLANS} value={plan} label={(p) => tr(PLANS[p].name)} onChange={setPlan} />
        <Chips options={[6, 12] as const} value={months} label={(m) => tr("{n} месяцев", { n: m })} onChange={setMonths} />
        <View style={styles.price}>
          <AppText variant="body" weight="bold">
            {tr(PLANS[plan].tagline)}
          </AppText>
          <AppText variant="bodySm" color={colors.textSecondary}>
            {showPrice
              ? tr("Абонемент на 6 месяцев: {total} со скидкой 20%", { total: formatTenge(subscriptionTotal(PLANS[plan])) })
              : tr("Стоимость абонемента на 12 месяцев назовёт менеджер")}
          </AppText>
        </View>

        <AppText variant="h4" weight="extrabold">
          {tr("Контакты")}
        </AppText>
        <TextField
          label={tr("Телефон *")}
          value={phone}
          onChangeText={changePhone}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          testID="lead-phone"
        />
        <TextField label={tr("Ваше имя")} placeholder={tr("Как к вам обращаться")} value={parentName} onChangeText={setParentName} autoComplete="name" />
        <TextField label={tr("Имя ребёнка")} placeholder={tr("Например, Алихан")} value={childName} onChangeText={setChildName} />

        <AppText variant="h4" weight="extrabold">
          {tr("Когда удобно позвонить")}
        </AppText>
        <Chips options={CALL_TIMES} value={callTime} label={(t) => tr(t)} onChange={setCallTime} />
        <TextField label={tr("Комментарий")} placeholder={tr("Вопросы, удобный мессенджер…")} value={comment} onChangeText={setComment} multiline />

        {error && (
          <AppText variant="bodySm" color={colors.error}>
            {error}
          </AppText>
        )}
        <Button
          title={tr("Отправить заявку")}
          icon="paper-plane-outline"
          loading={sending}
          disabled={!isPhoneComplete(phone)}
          onPress={submit}
          testID="lead-submit"
        />
        <AppText variant="caption" align="center">
          {tr("Менеджер Sparky свяжется с вами по этому номеру. Обязательное поле — только телефон.")}
        </AppText>
      </KeyboardAwareScrollView>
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
  center: {
    flex: 1,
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
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 12,
  },
  intro: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.primaryTint,
    borderRadius: radius.xl,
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
    backgroundColor: colors.white,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  price: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 12,
    gap: 2,
  },
});
