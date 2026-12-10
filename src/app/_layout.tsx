import { JetBrainsMono_400Regular } from "@expo-google-fonts/jetbrains-mono/400Regular";
import { JetBrainsMono_700Bold } from "@expo-google-fonts/jetbrains-mono/700Bold";
import { Nunito_400Regular } from "@expo-google-fonts/nunito/400Regular";
import { Nunito_500Medium } from "@expo-google-fonts/nunito/500Medium";
import { Nunito_600SemiBold } from "@expo-google-fonts/nunito/600SemiBold";
import { Nunito_700Bold } from "@expo-google-fonts/nunito/700Bold";
import { Nunito_800ExtraBold } from "@expo-google-fonts/nunito/800ExtraBold";
import { Nunito_900Black } from "@expo-google-fonts/nunito/900Black";
import { Unbounded_500Medium } from "@expo-google-fonts/unbounded/500Medium";
import { Unbounded_600SemiBold } from "@expo-google-fonts/unbounded/600SemiBold";
import { Unbounded_700Bold } from "@expo-google-fonts/unbounded/700Bold";
import { Unbounded_800ExtraBold } from "@expo-google-fonts/unbounded/800ExtraBold";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { CloudSync } from "@/components/CloudSync";
import { DemoGuard } from "@/components/demo/DemoGuard";
import { Reminders } from "@/components/Reminders";
import { UsageTracker } from "@/components/UsageTracker";
import { colors } from "@/constants/theme";
import { AuthProvider, isClerkEnabled } from "@/lib/auth";
import { LessonLangGate } from "@/lib/lessonLang";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    "Nunito-Regular": Nunito_400Regular,
    "Nunito-Medium": Nunito_500Medium,
    "Nunito-SemiBold": Nunito_600SemiBold,
    "Nunito-Bold": Nunito_700Bold,
    "Nunito-ExtraBold": Nunito_800ExtraBold,
    "Nunito-Black": Nunito_900Black,
    "Unbounded-Medium": Unbounded_500Medium,
    "Unbounded-SemiBold": Unbounded_600SemiBold,
    "Unbounded-Bold": Unbounded_700Bold,
    "Unbounded-ExtraBold": Unbounded_800ExtraBold,
    "JetBrainsMono-Regular": JetBrainsMono_400Regular,
    "JetBrainsMono-Bold": JetBrainsMono_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    // KeyboardProvider: keyboard insets for the forms. Android 15+ draws edge-to-edge, so the
    // system no longer shrinks the screen for the keyboard — the app has to (react-native-keyboard-controller).
    <KeyboardProvider>
      <AuthProvider>
        {isClerkEnabled && <CloudSync />}
        <UsageTracker />
        <StatusBar style="dark" />
        {/* «Язык уроков»: remounts the screens when a Kazakh or English translation is applied. */}
        <LessonLangGate>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="index" options={{ animation: "none" }} />
            <Stack.Screen name="onboarding" options={{ animation: "fade" }} />
            <Stack.Screen
              name="demo/[token]"
              options={{ animation: "fade", gestureEnabled: false }}
            />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="course-select" />
            <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
            <Stack.Screen name="lesson/[id]/index" />
            <Stack.Screen
              name="lesson/[id]/play"
              options={{
                animation: "slide_from_bottom",
                gestureEnabled: false,
              }}
            />
            <Stack.Screen
              name="lesson/[id]/video"
              options={{ animation: "slide_from_bottom" }}
            />
            <Stack.Screen name="lesson/[id]/notes" />
            <Stack.Screen
              name="test/[unitId]"
              options={{
                animation: "slide_from_bottom",
                gestureEnabled: false,
              }}
            />
            <Stack.Screen
              name="practice/[mode]"
              options={{
                animation: "slide_from_bottom",
                gestureEnabled: false,
              }}
            />
            <Stack.Screen
              name="flashcards"
              options={{ animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="ask"
              options={{
                presentation: "fullScreenModal",
                animation: "slide_from_bottom",
              }}
            />
            <Stack.Screen
              name="plans"
              options={{ animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="request"
              options={{ animation: "slide_from_bottom" }}
            />
            <Stack.Screen name="parent" />
            <Stack.Screen name="withdraw" />
            <Stack.Screen name="referral" />
            <Stack.Screen name="portfolio" />
            <Stack.Screen name="project/[id]" />
            <Stack.Screen name="about" />
            <Stack.Screen name="role" />
            <Stack.Screen name="account" />
            <Stack.Screen name="avatar" />
            <Stack.Screen name="it-test" />
            <Stack.Screen name="medals" />
            <Stack.Screen
              name="ranks"
              options={{
                presentation: "fullScreenModal",
                animation: "slide_from_bottom",
              }}
            />
          </Stack>
          {/* Daily study reminders (local notifications, Android/iOS): docs/notifications.md */}
          <Reminders />
        </LessonLangGate>
        <DemoGuard />
      </AuthProvider>
    </KeyboardProvider>
  );
}
