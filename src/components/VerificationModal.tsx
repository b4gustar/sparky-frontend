import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { colors, fonts } from "@/constants/theme";
import { tr } from "@/i18n/ui";

interface VerificationModalProps {
  visible: boolean;
  email: string;
  onClose: () => void;
  /** Resolves to true when the code was accepted. */
  onVerify: (code: string) => Promise<boolean>;
  onResend: () => Promise<void>;
  error?: string;
}

const CODE_LENGTH = 6;

/** Bottom sheet for the 6-digit email code Clerk sends. */
export function VerificationModal({ visible, onClose, ...rest }: VerificationModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* Mounted per opening, so the entered code starts empty every time. */}
      {visible && <VerificationSheet onClose={onClose} {...rest} />}
    </Modal>
  );
}

function VerificationSheet({ email, onClose, onVerify, onResend, error }: Omit<VerificationModalProps, "visible">) {
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resent, setResent] = useState(false);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 300);
    return () => clearTimeout(timer);
  }, []);

  const handleChange = async (text: string) => {
    const digits = text.replace(/[^0-9]/g, "").slice(0, CODE_LENGTH);
    setCode(digits);
    if (digits.length === CODE_LENGTH && !submitting) {
      setSubmitting(true);
      const accepted = await onVerify(digits);
      setSubmitting(false);
      if (!accepted) setCode("");
    }
  };

  const handleResend = async () => {
    setCode("");
    await onResend();
    setResent(true);
    setTimeout(() => inputRef.current?.focus(), 300);
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Pressable style={styles.overlay} onPress={onClose} accessibilityLabel={tr("Закрыть")} />
        <View style={styles.sheet}>
          <Pressable onPress={onClose} style={styles.close} hitSlop={10} accessibilityLabel={tr("Закрыть")}>
            <Ionicons name="close" size={22} color={colors.textSecondary} />
          </Pressable>

          <Text style={styles.title}>{tr("Проверь почту")}</Text>
          <Text style={styles.subtitle}>
            {tr("Мы отправили 6-значный код на")}{"\n"}
            <Text style={styles.email}>{email || tr("твою почту")}</Text>
          </Text>

          <Pressable onPress={() => inputRef.current?.focus()} style={styles.boxes}>
            {Array.from({ length: CODE_LENGTH }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.box,
                  code[i] ? styles.boxFilled : i === code.length ? styles.boxActive : styles.boxEmpty,
                ]}
              >
                <Text style={styles.boxText}>{code[i] ?? ""}</Text>
              </View>
            ))}
          </Pressable>

          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={handleChange}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={CODE_LENGTH}
            style={styles.hiddenInput}
            editable={!submitting}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable onPress={handleResend} style={styles.resend} hitSlop={8}>
            <Text style={styles.resendText}>
              {resent ? tr("Код отправлен ещё раз.") : tr("Не пришёл код?")}{" "}
              <Text style={styles.resendLink}>{tr("Отправить снова")}</Text>
            </Text>
          </Pressable>
        </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 40,
    alignItems: "center",
  },
  close: {
    position: "absolute",
    top: 16,
    right: 20,
    padding: 4,
  },
  title: {
    fontFamily: fonts.extrabold,
    fontSize: 22,
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 28,
  },
  email: {
    fontFamily: fonts.bold,
    color: colors.text,
  },
  boxes: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  box: {
    width: 46,
    height: 56,
    borderWidth: 1.5,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  boxEmpty: {
    borderColor: colors.border,
  },
  boxActive: {
    borderColor: colors.primary,
  },
  boxFilled: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  boxText: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.text,
  },
  hiddenInput: {
    position: "absolute",
    opacity: 0,
    width: 1,
    height: 1,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.error,
    textAlign: "center",
    marginBottom: 8,
  },
  resend: {
    marginTop: 8,
    paddingVertical: 4,
  },
  resendText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  resendLink: {
    fontFamily: fonts.bold,
    color: colors.primaryDark,
  },
});
