import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { useEffect } from "react";
import { AppState } from "react-native";

import { TabBar } from "@/components/TabBar";
import { useAppAuth, usePersistHydrated } from "@/lib/auth";
import { syncFamily } from "@/lib/family";
import { useCourseStore } from "@/store/courseStore";
import { useFamilyStore } from "@/store/familyStore";

export default function TabsLayout() {
  const { isLoaded, isSignedIn } = useAppAuth();
  const courseReady = usePersistHydrated(useCourseStore);
  const selectedCourse = useCourseStore((s) => s.selectedCourse);
  const familyId = useFamilyStore((s) => s.familyId);

  // Решения родителя из Telegram (вывод, реакции) подтягиваем при запуске и возврате в приложение
  useEffect(() => {
    if (!familyId) return;
    const run = () => void syncFamily().catch(() => {});
    run();
    const sub = AppState.addEventListener("change", (s) => s === "active" && run());
    const timer = setInterval(run, 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [familyId]);

  if (isLoaded && !isSignedIn) return <Redirect href="/onboarding" />;
  if (courseReady && !selectedCourse) return <Redirect href="/course-select" />;

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="mentor" />
      <Tabs.Screen name="sparks" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
