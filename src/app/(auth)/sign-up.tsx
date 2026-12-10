import { useSignUp } from "@clerk/expo";
import { type Href, router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AuthForm, AuthValues } from "@/components/AuthForm";
import { VerificationModal } from "@/components/VerificationModal";
import { isClerkEnabled } from "@/lib/auth";
import { tr } from "@/i18n/ui";
import { clerkErrorMessage } from "@/lib/clerkErrors";
import { useSocialAuth } from "@/lib/useSocialAuth";
import { useDemoAuthStore } from "@/store/demoAuthStore";

function DemoSignUp() {
  const signIn = useDemoAuthStore((s) => s.signIn);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // The (auth) layout redirects to "/" as soon as the user exists.
  return (
    <AuthForm
      mode="sign-up"
      isDemo
      loading={loading}
      error={error}
      onSubmit={async ({ name, email, password }) => {
        setLoading(true);
        setError((await signIn({ email, password, name, isNew: true })) ?? "");
        setLoading(false);
      }}
    />
  );
}

function ClerkSignUp() {
  const { signUp, fetchStatus } = useSignUp();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [codeError, setCodeError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const onSocial = useSocialAuth(setError);

  const handleSubmit = async ({ name, email: address, password }: AuthValues) => {
    setError("");
    setEmail(address);
    const { error: signUpError } = await signUp.password({
      emailAddress: address,
      password,
      unsafeMetadata: name ? { name } : undefined,
    });
    if (signUpError) {
      setError(clerkErrorMessage(signUpError, tr("Не получилось создать аккаунт.")));
      return;
    }
    const { error: sendError } = await signUp.verifications.sendEmailCode();
    if (sendError) {
      setError(clerkErrorMessage(sendError, tr("Не получилось отправить код подтверждения.")));
      return;
    }
    setCodeError("");
    setVerifying(true);
  };

  const handleVerify = async (code: string): Promise<boolean> => {
    const { error: verifyError } = await signUp.verifications.verifyEmailCode({ code });
    if (verifyError) {
      setCodeError(clerkErrorMessage(verifyError, tr("Неверный код.")));
      return false;
    }
    setCodeError("");
    if (signUp.status === "complete") {
      setVerifying(false);
      await signUp.finalize({
        navigate: ({ decorateUrl }) => router.replace(decorateUrl("/") as Href),
      });
    }
    return true;
  };

  return (
    <>
      <AuthForm
        mode="sign-up"
        isDemo={false}
        loading={fetchStatus === "fetching"}
        error={error}
        onSubmit={handleSubmit}
        onSocial={onSocial}
      >
        {/* Required for Clerk bot protection */}
        <View nativeID="clerk-captcha" />
      </AuthForm>
      <VerificationModal
        visible={verifying}
        email={email}
        error={codeError}
        onClose={() => setVerifying(false)}
        onVerify={handleVerify}
        onResend={async () => {
          await signUp.verifications.sendEmailCode();
        }}
      />
    </>
  );
}

export default function SignUpScreen() {
  return isClerkEnabled ? <ClerkSignUp /> : <DemoSignUp />;
}
