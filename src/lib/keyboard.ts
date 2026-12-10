import { type RefObject, useEffect, useRef } from "react";
import type { ScrollView } from "react-native";
import { KeyboardEvents } from "react-native-keyboard-controller";

/**
 * Space kept between a focused field and the keyboard (KeyboardAwareScrollView `bottomOffset`),
 * so the button under the field stays in sight while a child types.
 */
export const KEYBOARD_GAP = 96;

/**
 * Keeps the end of a scroll view in sight while the keyboard is open: the answer field of a lesson
 * step, the latest chat message. Returns the scroll view's `onLayout` — the view shrinks only after
 * the keyboard has opened, so scrolling has to follow that layout change, not just the keyboard event.
 */
export function useScrollToEndWithKeyboard(scrollRef: RefObject<ScrollView | null>) {
  const open = useRef(false);
  useEffect(() => {
    const subs = [
      KeyboardEvents.addListener("keyboardWillShow", () => {
        open.current = true;
      }),
      KeyboardEvents.addListener("keyboardDidShow", () => scrollRef.current?.scrollToEnd({ animated: true })),
      KeyboardEvents.addListener("keyboardWillHide", () => {
        open.current = false;
      }),
    ];
    return () => subs.forEach((sub) => sub.remove());
  }, [scrollRef]);
  return () => {
    if (open.current) scrollRef.current?.scrollToEnd({ animated: false });
  };
}
