import { useAuth, useClerk } from "@clerk/expo";
import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { colors } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import { isClerkEnabled } from "@/lib/auth";
import { clerkErrorMessage } from "@/lib/clerkErrors";

// Сюда Clerk возвращает после входа через Google на вебе: завершаем вход (или регистрацию)
// и уводим на главную. Без Clerk (демо) здесь делать нечего.

function ClerkCallback() {
  const clerk = useClerk();
  // isLoaded из useAuth перерисовывает экран, когда Clerk готов (clerk.loaded — нет)
  const { isLoaded, isSignedIn } = useAuth();
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn) {
      router.replace("/");
      return;
    }
    let alive = true;
    // Clerk уже вернул результат Google в signIn: complete — входим; transferable — такого
    // пользователя ещё нет, превращаем вход в регистрацию (signUp с transfer).
    const finish = async () => {
      const client = clerk.client;
      if (!client) throw new Error("Clerk не загрузился.");
      const signIn = client.signIn;
      if (signIn.status === "complete" && signIn.createdSessionId) {
        await clerk.setActive({ session: signIn.createdSessionId });
        return;
      }
      if (signIn.firstFactorVerification?.status === "transferable") {
        const signUp = await client.signUp.create({ transfer: true });
        if (signUp.status === "complete" && signUp.createdSessionId) {
          await clerk.setActive({ session: signUp.createdSessionId });
          return;
        }
        throw new Error(`Clerk просит ещё данные: ${signUp.missingFields.join(", ") || signUp.status}.`);
      }
      // Регистрация, начатая с экрана регистрации
      const signUp = client.signUp;
      if (signUp.status === "complete" && signUp.createdSessionId) {
        await clerk.setActive({ session: signUp.createdSessionId });
        return;
      }
      throw new Error(`Вход не завершён. Статус: ${signIn.status ?? "—"}, проверка: ${signIn.firstFactorVerification?.status ?? "—"}.`);
    };
    finish()
      .then(() => alive && router.replace("/"))
      .catch((e) => {
        console.error("[sso-callback]", e);
        if (alive) setFailed(e instanceof Error && !("errors" in e) ? e.message : clerkErrorMessage(e, "Clerk не завершил вход."));
      });
    return () => {
      alive = false;
    };
  }, [clerk, isLoaded, isSignedIn]);

  if (failed) {
    return (
      <View style={styles.center}>
        <Mascot size={120} pose="sad" />
        <AppText variant="h3" align="center">
          {tr("Не получилось войти")}
        </AppText>
        <AppText variant="bodySm" align="center" color={colors.textSecondary}>
          {failed}
        </AppText>
        <Button title={tr("Попробовать ещё раз")} onPress={() => router.replace("/sign-in")} />
      </View>
    );
  }
  return (
    <View style={styles.center}>
      <Mascot size={120} pose="wave" />
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

export default function SsoCallback() {
  if (!isClerkEnabled) return <Redirect href="/" />;
  return <ClerkCallback />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 24, backgroundColor: colors.background },
});
