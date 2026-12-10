import { Modal, Pressable, StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";
import { tr } from "@/i18n/ui";

import { AppText } from "./AppText";
import { Button } from "./Button";

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Cross-platform confirm dialog (Alert.alert has no buttons on web). */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = tr("Отмена"),
  destructive,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel={tr("Закрыть")} />
        <View style={styles.card}>
          <AppText variant="h3" align="center">
            {title}
          </AppText>
          <AppText color={colors.textSecondary} align="center">
            {message}
          </AppText>
          <View style={styles.actions}>
            <Button title={cancelLabel} variant="outline" onPress={onCancel} style={styles.flex} />
            <Button
              title={confirmLabel}
              variant={destructive ? "danger" : "primary"}
              onPress={onConfirm}
              style={styles.flex}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: colors.white,
    borderRadius: radius.xxl,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: 22,
    gap: 10,
    boxShadow: `0px 6px 0px ${colors.ink}`,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  flex: {
    flex: 1,
  },
});
