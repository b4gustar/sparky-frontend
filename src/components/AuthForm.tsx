import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ReactNode, useRef, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radius } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import { useSocialProviders } from "@/lib/socialProviders";
import { MIN_DEMO_PASSWORD } from "@/store/demoAuthStore";
import { KEYBOARD_GAP } from "@/lib/keyboard";

import { AppText } from "./AppText";
import { Button } from "./Button";
import { Mascot } from "./illustrations/Mascot";
import { SocialButton } from "./SocialButton";
import { TextField } from "./TextField";

export type SocialStrategy = "oauth_google" | "oauth_apple";



export interface AuthValues {
  name: string;
  email: string;
  password: string;
}

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
  /** Demo mode has no social login — the account and its password hash live on the device. */
  isDemo: boolean;
  loading: boolean;
  error: string;
  onSubmit: (values: AuthValues) => void;
  onSocial?: (strategy: SocialStrategy) => void;
  children?: ReactNode;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Built during render so tr() sees the chosen language.
const copyFor = (mode: AuthFormProps["mode"]) =>
  mode === "sign-up"
    ? {
        title: tr("Создай аккаунт"),
        subtitle: tr("Начни свой путь в программирование"),
        submit: tr("Зарегистрироваться"),
        footer: tr("Уже есть аккаунт?"),
        link: tr("Войти"),
        href: "/(auth)/sign-in" as const,
      }
    : {
        title: tr("С возвращением!"),
        subtitle: tr("Продолжим учиться? Sparky соскучился."),
        submit: tr("Войти"),
        footer: tr("Нет аккаунта?"),
        link: tr("Регистрация"),
        href: "/(auth)/sign-up" as const,
      };

export function AuthForm({ mode, isDemo, loading, error, onSubmit, onSocial, children }: AuthFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Только соцсети, включённые в Clerk; в демо-режиме кнопок нет (onSocial не передают)
  const providers = useSocialProviders();
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const copy = copyFor(mode);

  const minLength = isDemo ? MIN_DEMO_PASSWORD : 8;
  const passwordOk = mode === "sign-up" ? password.length >= minLength : password.length > 0;
  const canSubmit = EMAIL.test(email.trim()) && passwordOk && !loading;

  const submit = () => {
    if (canSubmit) onSubmit({ name: name.trim(), email: email.trim(), password });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAwareScrollView style={styles.flex} contentContainerStyle={styles.scroll} bottomOffset={KEYBOARD_GAP} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/onboarding"))}
          style={styles.back}
          hitSlop={10}
          accessibilityLabel={tr("Назад")}
        >
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>

        <AppText variant="h1" style={styles.title}>
          {copy.title}
        </AppText>
        <AppText variant="bodyLg" color={colors.textSecondary} style={styles.subtitle}>
          {copy.subtitle}
        </AppText>

        <View style={styles.mascot}>
          <Mascot size={150} pose={mode === "sign-in" ? "wink" : "wave"} />
        </View>

        {isDemo && (
          <View style={styles.demo}>
            <Ionicons name="information-circle" size={18} color={colors.primaryDark} />
            <AppText variant="bodySm" color={colors.primaryDark} style={styles.demoText}>
              {tr("Аккаунт хранится на этом устройстве. Запомни логин и пароль — по ним ты войдёшь снова.")}
            </AppText>
          </View>
        )}

        <View style={styles.fields}>
          {mode === "sign-up" && (
            <TextField
              label={tr("Имя")}
              value={name}
              onChangeText={setName}
              placeholder={tr("Как тебя зовут?")}
              autoCapitalize="words"
              autoComplete="given-name"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              testID="auth-name"
            />
          )}
          <TextField
            ref={emailRef}
            label={tr("Логин (почта)")}
            value={email}
            onChangeText={setEmail}
            placeholder="alex@gmail.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            testID="auth-email"
          />
          <TextField
            ref={passwordRef}
            label={mode === "sign-up" ? tr("Пароль (от {n} символов)", { n: minLength }) : tr("Пароль")}
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secure
            autoCapitalize="none"
            autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
            returnKeyType="done"
            onSubmitEditing={submit}
            testID="auth-password"
          />
        </View>

        {error ? (
          <AppText variant="bodySm" color={colors.error} style={styles.error}>
            {error}
          </AppText>
        ) : null}

        <Button
          title={copy.submit}
          onPress={submit}
          disabled={!canSubmit}
          loading={loading}
          style={styles.submit}
          testID="auth-submit"
        />

        {onSocial && providers.length > 0 && (
          <>
            <View style={styles.divider}>
              <View style={styles.line} />
              <AppText variant="bodySm" color={colors.textSecondary}>
                {tr("или продолжи с")}
              </AppText>
              <View style={styles.line} />
            </View>
            <View style={styles.social}>
              {providers.includes("oauth_google") && (
                <SocialButton
                  icon={<Ionicons name="logo-google" size={20} color="#DB4437" />}
                  label={tr("Продолжить с Google")}
                  onPress={() => onSocial("oauth_google")}
                  disabled={loading}
                />
              )}
              {providers.includes("oauth_apple") && (
                <SocialButton
                  icon={<Ionicons name="logo-apple" size={21} color={colors.text} />}
                  label={tr("Продолжить с Apple")}
                  onPress={() => onSocial("oauth_apple")}
                  disabled={loading}
                />
              )}
            </View>
          </>
        )}

        <View style={styles.footer}>
          <AppText color={colors.textSecondary}>{copy.footer} </AppText>
          <Pressable onPress={() => router.replace(copy.href)} hitSlop={8}>
            <AppText weight="bold" color={colors.primaryDark}>
              {copy.link}
            </AppText>
          </Pressable>
        </View>

        {children}
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  back: {
    marginTop: 8,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 3px 0px ${colors.ink}`,
  },
  title: {
    marginTop: 14,
  },
  subtitle: {
    marginTop: 6,
  },
  mascot: {
    alignItems: "center",
    marginTop: 12,
    marginBottom: 4,
  },
  demo: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: colors.primaryTint,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    borderStyle: "dashed",
    padding: 12,
    marginBottom: 14,
  },
  demoText: {
    flex: 1,
  },
  fields: {
    gap: 12,
  },
  error: {
    marginTop: 10,
  },
  submit: {
    marginTop: 18,
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 22,
  },
  line: {
    flex: 1,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.border,
  },
  social: {
    gap: 12,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 24,
  },
});
