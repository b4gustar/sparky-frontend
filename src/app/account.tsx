import { useUser } from "@clerk/expo";
import { router } from "expo-router";
import { ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { UserAvatar } from "@/components/Gamification";
import { ScreenHeader } from "@/components/ScreenHeader";
import { TextField } from "@/components/TextField";
import { VerificationModal } from "@/components/VerificationModal";
import { colors, radius } from "@/constants/theme";
import { isClerkEnabled, useAppAuth } from "@/lib/auth";
import { tr } from "@/i18n/ui";
import { clerkErrorMessage } from "@/lib/clerkErrors";
import { demoHasPassword, MIN_DEMO_PASSWORD, useDemoAuthStore } from "@/store/demoAuthStore";
import { KEYBOARD_GAP } from "@/lib/keyboard";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Notice = { kind: "ok" | "error"; text: string } | null;

function Card({ title, children, notice }: { title: string; children: ReactNode; notice: Notice }) {
  return (
    <View style={styles.card}>
      <AppText variant="h4" weight="extrabold">
        {title}
      </AppText>
      {children}
      {notice && (
        <AppText variant="bodySm" weight="semibold" color={notice.kind === "ok" ? colors.success : colors.error}>
          {notice.text}
        </AppText>
      )}
    </View>
  );
}

interface AccountActions {
  initialName: string;
  initialEmail: string;
  hasPassword: boolean;
  minPassword: number;
  saveName: (name: string) => Promise<string | null>;
  saveEmail: (email: string) => Promise<string | null>;
  savePassword: (current: string, next: string) => Promise<string | null>;
  /** The account still has the default password a curator gave it. */
  mustChangePassword?: boolean;
  /** Clerk asks to confirm a new email with a code. */
  verification?: ReactNode;
}

function AccountForm({ initialName, initialEmail, hasPassword, minPassword, saveName, saveEmail, savePassword, verification, mustChangePassword }: AccountActions) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState<"name" | "email" | "password" | null>(null);
  const [notices, setNotices] = useState<Record<"name" | "email" | "password", Notice>>({ name: null, email: null, password: null });

  const run = async (key: "name" | "email" | "password", action: () => Promise<string | null>, ok: string) => {
    setBusy(key);
    const error = await action();
    setBusy(null);
    setNotices((n) => ({ ...n, [key]: error ? { kind: "error", text: error } : { kind: "ok", text: ok } }));
    return !error;
  };

  const passwordError =
    next.length > 0 && next.length < minPassword
      ? tr("Пароль — от {n} символов", { n: minPassword })
      : repeat.length > 0 && repeat !== next
        ? tr("Пароли не совпадают")
        : "";

  return (
    <KeyboardAwareScrollView contentContainerStyle={styles.scroll} bottomOffset={KEYBOARD_GAP} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={styles.avatarRow}>
        <UserAvatar size={72} />
        <Button title={tr("Сменить аватар")} size="sm" variant="secondary" onPress={() => router.push("/avatar")} />
      </View>

      <Card title={tr("Имя")} notice={notices.name}>
        <TextField label={tr("Как тебя зовут?")} value={name} onChangeText={setName} autoCapitalize="words" autoComplete="given-name" testID="account-name" />
        <Button
          title={tr("Сохранить имя")}
          size="sm"
          loading={busy === "name"}
          disabled={!name.trim() || name.trim() === initialName}
          onPress={() => run("name", () => saveName(name.trim()), tr("Имя сохранено"))}
        />
      </Card>

      <Card title={tr("Логин")} notice={notices.email}>
        <TextField
          label={tr("Почта для входа")}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          testID="account-email"
        />
        <Button
          title={tr("Сменить логин")}
          size="sm"
          loading={busy === "email"}
          disabled={!EMAIL.test(email.trim()) || email.trim().toLowerCase() === initialEmail.toLowerCase()}
          onPress={() => run("email", () => saveEmail(email.trim()), tr("Логин изменён"))}
        />
      </Card>

      <Card title={tr("Пароль")} notice={notices.password ?? (mustChangePassword ? { kind: "error", text: tr("У тебя стандартный пароль от школы. Придумай свой, чтобы никто другой не смог войти.") } : null)}>
        {hasPassword && (
          <TextField label={tr("Текущий пароль")} value={current} onChangeText={setCurrent} secure autoCapitalize="none" autoComplete="current-password" />
        )}
        <TextField
          label={tr("Новый пароль (от {n} символов)", { n: minPassword })}
          value={next}
          onChangeText={setNext}
          secure
          autoCapitalize="none"
          autoComplete="new-password"
          testID="account-password"
        />
        <TextField label={tr("Повтори новый пароль")} value={repeat} onChangeText={setRepeat} secure autoCapitalize="none" autoComplete="new-password" />
        {passwordError ? (
          <AppText variant="bodySm" color={colors.error}>
            {passwordError}
          </AppText>
        ) : null}
        <Button
          title={hasPassword ? tr("Сменить пароль") : tr("Задать пароль")}
          size="sm"
          loading={busy === "password"}
          disabled={Boolean(passwordError) || next.length < minPassword || repeat !== next || (hasPassword && !current)}
          onPress={async () => {
            if (await run("password", () => savePassword(current, next), tr("Пароль изменён"))) {
              setCurrent("");
              setNext("");
              setRepeat("");
            }
          }}
        />
      </Card>
      {verification}
    </KeyboardAwareScrollView>
  );
}

function DemoAccount() {
  const user = useDemoAuthStore((s) => s.user);
  const updateName = useDemoAuthStore((s) => s.updateName);
  const changeEmail = useDemoAuthStore((s) => s.changeEmail);
  const changePassword = useDemoAuthStore((s) => s.changePassword);
  if (!user) return null;
  return (
    <AccountForm
      initialName={user.name ?? ""}
      initialEmail={user.email}
      hasPassword={demoHasPassword(user)}
      minPassword={MIN_DEMO_PASSWORD}
      saveName={async (name) => {
        updateName(name);
        return null;
      }}
      saveEmail={async (email) => changeEmail(email)}
      savePassword={changePassword}
    />
  );
}

function ClerkAccount() {
  const { user } = useUser();
  const [pending, setPending] = useState<{ email: string; verify: (code: string) => Promise<boolean>; resend: () => Promise<void> } | null>(null);
  const [codeError, setCodeError] = useState("");
  if (!user) return null;

  const saveEmail = async (email: string) => {
    try {
      const address = await user.createEmailAddress({ email });
      await address.prepareVerification({ strategy: "email_code" });
      setCodeError("");
      setPending({
        email,
        resend: async () => {
          await address.prepareVerification({ strategy: "email_code" });
        },
        verify: async (code) => {
          try {
            const verified = await address.attemptVerification({ code });
            await user.update({ primaryEmailAddressId: verified.id });
            setPending(null);
            return true;
          } catch (error) {
            setCodeError(clerkErrorMessage(error, tr("Код не подошёл.")));
            return false;
          }
        },
      });
      return tr("Мы отправили код на новую почту — введи его, чтобы сменить логин.");
    } catch (error) {
      return clerkErrorMessage(error, tr("Не получилось сменить почту."));
    }
  };

  return (
    <AccountForm
      initialName={user.firstName ?? ""}
      initialEmail={user.primaryEmailAddress?.emailAddress ?? ""}
      hasPassword={user.passwordEnabled}
      minPassword={8}
      mustChangePassword={user.unsafeMetadata?.mustChangePassword === true}
      saveName={async (name) => {
        try {
          await user.update({ firstName: name });
          return null;
        } catch (error) {
          return clerkErrorMessage(error, tr("Не получилось сохранить имя."));
        }
      }}
      saveEmail={saveEmail}
      savePassword={async (current, next) => {
        try {
          await user.updatePassword({ currentPassword: current || undefined, newPassword: next });
          if (user.unsafeMetadata?.mustChangePassword) {
            await user.update({ unsafeMetadata: { ...user.unsafeMetadata, mustChangePassword: false } }).catch(() => {});
          }
          return null;
        } catch (error) {
          return clerkErrorMessage(error, tr("Не получилось сменить пароль."));
        }
      }}
      verification={
        <VerificationModal
          visible={Boolean(pending)}
          email={pending?.email ?? ""}
          onClose={() => setPending(null)}
          onVerify={(code) => pending?.verify(code) ?? Promise.resolve(false)}
          onResend={() => pending?.resend() ?? Promise.resolve()}
          error={codeError}
        />
      }
    />
  );
}

/** Profile editor: name, login (email) and password — for Clerk and demo accounts. */
export default function AccountScreen() {
  const { isSignedIn, mode } = useAppAuth();
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title={tr("Аккаунт")} fallback="/(tabs)/profile" />
      <View style={styles.flex}>
        {mode === "guest" ? (
          <View style={styles.guest}>
            <AppText variant="h3" align="center">
              {tr("Это демо-аккаунт")}
            </AppText>
            <AppText variant="body" align="center" color={colors.textSecondary}>
              {tr("Имя, почту и пароль можно будет задать, когда родитель подключит Sparky.")}
            </AppText>
          </View>
        ) : (
          isSignedIn && (isClerkEnabled ? <ClerkAccount /> : <DemoAccount />)
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  guest: {
    margin: 20,
    gap: 8,
    padding: 20,
    borderRadius: radius.xl,
    backgroundColor: colors.primaryTint,
  },
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 14,
  },
  avatarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
    gap: 12,
  },
});
