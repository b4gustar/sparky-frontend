import { useSignIn } from "@clerk/expo";
import { type Href, router } from "expo-router";
import { useState } from "react";

import { AuthForm, AuthValues } from "@/components/AuthForm";
import { VerificationModal } from "@/components/VerificationModal";
import { isClerkEnabled } from "@/lib/auth";
import { tr } from "@/i18n/ui";
import { clerkErrorMessage } from "@/lib/clerkErrors";
import { useSocialAuth } from "@/lib/useSocialAuth";
import { useDemoAuthStore } from "@/store/demoAuthStore";

function DemoSignIn() {
  const signIn = useDemoAuthStore((s) => s.signIn);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  return (
    <AuthForm
      mode="sign-in"
      isDemo
      loading={loading}
      error={error}
      onSubmit={async ({ email, password }) => {
        setLoading(true);
        setError((await signIn({ email, password })) ?? "");
        setLoading(false);
      }}
    />
  );
}

function ClerkSignIn() {
  const { signIn, fetchStatus } = useSignIn();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [codeError, setCodeError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const onSocial = useSocialAuth(setError);

  const finalize = () =>
    signIn.finalize({
      navigate: ({ decorateUrl }) => router.replace(decorateUrl("/") as Href),
    });

  const handleSubmit = async ({ email: address, password }: AuthValues) => {
    setError("");
    setEmail(address);
    const { error: signInError } = await signIn.password({ emailAddress: address, password });
    if (signInError) {
      setError(clerkErrorMessage(signInError, tr("Не получилось войти.")));
      return;
    }

    if (signIn.status === "complete") {
      await finalize();
      return;
    }

    // New device or 2FA: confirm with a code sent by email.
    if (signIn.status === "needs_second_factor" || signIn.status === "needs_client_trust") {
      const { error: sendError } = await signIn.mfa.sendEmailCode();
      if (sendError) {
        setError(clerkErrorMessage(sendError, tr("Не получилось отправить код.")));
        return;
      }
      setCodeError("");
      setVerifying(true);
      return;
    }

    setError(tr("Для входа нужен дополнительный шаг, который пока не поддерживается в приложении."));
  };

  const handleVerify = async (code: string): Promise<boolean> => {
    const { error: verifyError } = await signIn.mfa.verifyEmailCode({ code });
    if (verifyError) {
      setCodeError(clerkErrorMessage(verifyError, tr("Неверный код.")));
      return false;
    }
    setCodeError("");
    if (signIn.status === "complete") {
      setVerifying(false);
      await finalize();
    }
    return true;
  };

  return (
    <>
      <AuthForm
        mode="sign-in"
        isDemo={false}
        loading={fetchStatus === "fetching"}
        error={error}
        onSubmit={handleSubmit}
        onSocial={onSocial}
      />
      <VerificationModal
        visible={verifying}
        email={email}
        error={codeError}
        onClose={() => setVerifying(false)}
        onVerify={handleVerify}
        onResend={async () => {
          await signIn.mfa.sendEmailCode();
        }}
      />
    </>
  );
}

export default function SignInScreen() {
  return isClerkEnabled ? <ClerkSignIn /> : <DemoSignIn />;
}
