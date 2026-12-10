import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SparksAmount } from "@/components/SparksAmount";
import { TextField } from "@/components/TextField";
import { colors, fonts, radius } from "@/constants/theme";
import { SUBSCRIPTIONS_ENABLED } from "@/data/plans";
import { useAppAuth } from "@/lib/auth";
import { isReferralCode, REFERRAL_INVITE_BONUS, REFERRAL_WELCOME_BONUS, referralCode } from "@/lib/sparks";
import { useWalletStore } from "@/store/walletStore";
import { APP_URL } from "@/lib/links";
import { KEYBOARD_GAP } from "@/lib/keyboard";
import { tr } from "@/i18n/ui";

export default function ReferralScreen() {
  const { user } = useAppAuth();
  const usedReferral = useWalletStore((s) => s.usedReferral);
  const applyReferral = useWalletStore((s) => s.applyReferral);
  const [copied, setCopied] = useState(false);
  const [friendCode, setFriendCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const code = referralCode(user?.id ?? "guest");
  const message = tr("Учусь программировать в Sparky и получаю Спарки за уроки! Введи мой код {code} — и получишь {bonus} Спарков на старте: {url}", { code, bonus: REFERRAL_WELCOME_BONUS, url: APP_URL });

  const copy = async () => {
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const apply = () => {
    const value = friendCode.trim().toUpperCase();
    if (!isReferralCode(value)) {
      setError(tr("Код выглядит как SPARKY-XXXXX"));
      return;
    }
    if (value === code) {
      setError(tr("Это твой собственный код 🙂"));
      return;
    }
    setError(null);
    applyReferral(value);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title={tr("Пригласи друга")} fallback="/(tabs)/sparks" />
      <KeyboardAwareScrollView contentContainerStyle={styles.scroll} bottomOffset={KEYBOARD_GAP} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Mascot size={120} pose="wink" />
          <AppText variant="h2" align="center">
            {tr("Учитесь вместе — и зарабатывайте")}
          </AppText>
        </View>

        <View style={styles.rules}>
          <View style={styles.rule}>
            <View style={styles.step}>
              <Text style={styles.stepText}>1</Text>
            </View>
            <AppText variant="body" style={styles.flex}>
              {tr("Друг вводит твой код и получает на старте")}
            </AppText>
            <SparksAmount value={REFERRAL_WELCOME_BONUS} signed size={14} />
          </View>
          {SUBSCRIPTIONS_ENABLED && (
            <View style={styles.rule}>
              <View style={styles.step}>
                <Text style={styles.stepText}>2</Text>
              </View>
              <AppText variant="body" style={styles.flex}>
                {tr("Когда его родитель оформит платный тариф, ты получишь")}
              </AppText>
              <SparksAmount value={REFERRAL_INVITE_BONUS} signed size={14} />
            </View>
          )}
        </View>

        <View style={styles.codeCard}>
          <AppText variant="caption" color="rgba(255,255,255,0.6)">
            {tr("Твой код")}
          </AppText>
          <Text style={styles.code} selectable>
            {code}
          </Text>
          <View style={styles.row}>
            <Pressable onPress={copy} style={styles.codeButton}>
              <Ionicons name={copied ? "checkmark" : "copy-outline"} size={18} color={colors.white} />
              <AppText variant="bodySm" weight="bold" color={colors.white}>
                {copied ? tr("Скопировано") : tr("Копировать")}
              </AppText>
            </Pressable>
            <Pressable onPress={() => Share.share({ message }).catch(() => {})} style={[styles.codeButton, styles.shareButton]}>
              <Ionicons name="share-social-outline" size={18} color={colors.onPrimary} />
              <AppText variant="bodySm" weight="bold" color={colors.onPrimary}>
                {tr("Поделиться")}
              </AppText>
            </Pressable>
          </View>
        </View>

        <AppText variant="h4" weight="extrabold">
          {tr("Тебя пригласил друг?")}
        </AppText>
        {usedReferral ? (
          <View style={styles.used}>
            <Ionicons name="checkmark-circle" size={22} color={colors.success} />
            <AppText variant="body" style={styles.flex}>
              {tr("Код {code} активирован — бонус +{bonus} Спарков уже на балансе.", { code: usedReferral, bonus: REFERRAL_WELCOME_BONUS })}
            </AppText>
          </View>
        ) : (
          <View style={styles.form}>
            <TextField
              label={tr("Код друга")}
              placeholder="SPARKY-XXXXX"
              value={friendCode}
              onChangeText={(v) => {
                setFriendCode(v);
                setError(null);
              }}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            {error && (
              <AppText variant="bodySm" color={colors.error}>
                {error}
              </AppText>
            )}
            <Button title={tr("Получить бонус")} onPress={apply} disabled={friendCode.trim().length < 6} />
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
    gap: 16,
  },
  hero: {
    alignItems: "center",
    gap: 6,
  },
  rules: {
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 16,
  },
  rule: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  step: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.dark,
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: {
    fontFamily: fonts.extrabold,
    fontSize: 14,
    color: colors.white,
  },
  codeCard: {
    backgroundColor: colors.dark,
    borderRadius: radius.xl,
    padding: 18,
    gap: 8,
  },
  code: {
    fontFamily: fonts.monoBold,
    fontSize: 26,
    color: colors.primary,
    letterSpacing: 1,
  },
  codeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.25)",
    paddingVertical: 10,
  },
  shareButton: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  used: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.greenSoft,
    borderRadius: radius.lg,
    padding: 14,
  },
  form: {
    gap: 10,
  },
});
