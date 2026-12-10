import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { tr } from "@/i18n/ui";
import { FullAccessLock } from "@/components/FullAccessLock";
import { PracticePanel } from "@/components/PracticePanel";
import { ScreenHeader } from "@/components/ScreenHeader";
import { colors } from "@/constants/theme";
import { getCourse } from "@/data";
import { useFullAccess } from "@/lib/access";
import { useCourseStore } from "@/store/courseStore";

/** Практика курса: повторение, работа над ошибками, карточки-словарь. Открывается с пути. */
export default function PracticeScreen() {
  const course = getCourse(useCourseStore((s) => s.selectedCourse));
  const full = useFullAccess();
  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title={tr("Практика")} fallback="/(tabs)" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {!full ? (
          <FullAccessLock
            title={tr("Практика и словарь")}
            text={tr("Повторение, работа над ошибками и карточки — в полном доступе.")}
            from="/practice"
          />
        ) : (
          course && <PracticePanel courseId={course.id} courseName={course.name} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 16, paddingBottom: 40 },
});
