import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { colors } from "@/constants/theme";
import { PLANS } from "@/data/plans";
import { tr, trPlural } from "@/i18n/ui";
import { useAppAuth } from "@/lib/auth";
import { redeemAccessCode } from "@/lib/leads";
import { useFamilyStore } from "@/store/familyStore";

import { AppText } from "./AppText";
import { Button } from "./Button";
import { TextField } from "./TextField";

/** The code a manager sends after the family pays an invoice; it opens the plan for N months. */
export function AccessCodeForm() {
  const activatePlan = useFamilyStore((s) => s.activatePlan);
  const setAccountGrant = useFamilyStore((s) => s.setAccountGrant);
  const { getToken } = useAppAuth();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const redeem = async () => {
    setBusy(true);
    setMessage(null);
    const result = await redeemAccessCode(code.trim(), await getToken().catch(() => null));
    setBusy(false);
    if ("error" in result) {
      setMessage({ ok: false, text: result.error });
      return;
    }
    // The account's access (from the server) works on every device; the device plan covers demo mode.
    if (result.grant) setAccountGrant(result.grant);
    if (!result.again) activatePlan(result.plan, result.months);
    setCode("");
    setMessage({
      ok: true,
      text: result.again
        ? tr("Этот код уже активирован в твоём аккаунте, всё работает")
        : tr("Готово! Тариф «{plan}» открыт на {n} {months}", { plan: tr(PLANS[result.plan].name), n: result.months, months: trPlural(result.months, ["месяц", "месяца", "месяцев"]) }),
    });
  };

  return (
    <View style={styles.form}>
      <TextField
        label={tr("Код доступа от менеджера")}
        placeholder="SPK-PRO-6-XXXX-XXXXXXXX"
        value={code}
        onChangeText={(v) => {
          setCode(v.toUpperCase());
          setMessage(null);
        }}
        autoCapitalize="characters"
        autoCorrect={false}
        testID="access-code"
      />
      {message && (
        <AppText variant="bodySm" weight="semibold" color={message.ok ? colors.success : colors.error}>
          {message.text}
        </AppText>
      )}
      <Button title={tr("Активировать")} size="sm" loading={busy} disabled={code.trim().length < 10} onPress={redeem} testID="access-redeem" />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 8,
  },
});
