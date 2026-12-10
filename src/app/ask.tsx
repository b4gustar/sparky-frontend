import { router, useLocalSearchParams } from "expo-router";

import { MentorChat } from "@/components/mentor/MentorChat";

/** Mentor chat opened from a lesson ("Спросить Sparky" after a mistake). */
export default function AskScreen() {
  const { prompt, fallback } = useLocalSearchParams<{ prompt?: string; fallback?: string }>();
  return <MentorChat variant="modal" initialPrompt={prompt} fallbackReply={fallback} onClose={() => router.back()} />;
}
