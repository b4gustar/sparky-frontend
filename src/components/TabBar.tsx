import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useEffect, useState } from "react";
import { Keyboard, Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { tr } from "@/i18n/ui";

const CIRCLE_SIZE = 52;
const TAB_HEIGHT = 64;
/** How far the icon drops to sit in the middle of the circle when its tab is active. */
const ICON_SHIFT = 8;
const SLIDE_MS = 320;
// Ease-out without overshoot, run as a CSS transition: the browser (or the UI thread on phones)
// animates it, so a busy JS thread can't freeze or rewind the circle. The old spring
// (Reanimated 4 default mass 4) swung past the tab and back.
const EASE_OUT = cubicBezier(0.33, 1, 0.68, 1);
/** The icon of the tab we move to turns white while the circle arrives, not before. */
const ARRIVE_DELAY = 120;

type IconName = keyof typeof Ionicons.glyphMap;

const TABS: Record<string, { icon: IconName; activeIcon: IconName }> = {
  index: { icon: "map-outline", activeIcon: "map" },
  mentor: { icon: "paw-outline", activeIcon: "paw" },
  sparks: { icon: "wallet-outline", activeIcon: "wallet" },
  profile: { icon: "person-outline", activeIcon: "person" },
};

/** Tab names, read during render so tr() picks the current language. */
function tabLabel(name: string): string {
  if (name === "index") return tr("Путь");
  if (name === "mentor") return "Sparky";
  if (name === "sparks") return tr("Кошелёк");
  if (name === "profile") return tr("Профиль");
  return name;
}

function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

interface TabItemProps {
  label: string;
  icon: IconName;
  activeIcon: IconName;
  focused: boolean;
  animate: boolean;
  onPress: () => void;
  testID: string;
}

function TabItem({ label, icon, activeIcon, focused, animate, onPress, testID }: TabItemProps) {
  const fade = {
    transitionProperty: "opacity",
    transitionDuration: animate ? 200 : 0,
    transitionDelay: focused ? ARRIVE_DELAY : 0,
    transitionTimingFunction: "ease-out",
  } as const;

  return (
    <Pressable
      onPress={onPress}
      style={styles.tab}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      testID={testID}
    >
      <Animated.View
        style={[
          styles.icon,
          {
            transform: [{ translateY: focused ? ICON_SHIFT : 0 }],
            transitionProperty: "transform",
            transitionDuration: animate ? SLIDE_MS : 0,
            transitionTimingFunction: EASE_OUT,
          },
        ]}
      >
        <Animated.View style={[styles.iconLayer, { opacity: focused ? 0 : 1 }, fade]}>
          <Ionicons name={icon} size={22} color={colors.textSecondary} />
        </Animated.View>
        <Animated.View style={[styles.iconLayer, { opacity: focused ? 1 : 0 }, fade]}>
          <Ionicons name={activeIcon} size={22} color={colors.onPrimary} />
        </Animated.View>
      </Animated.View>
      <Animated.Text
        style={[
          styles.label,
          {
            opacity: focused ? 0 : 1,
            transform: [{ translateY: focused ? 6 : 0 }],
            transitionProperty: ["opacity", "transform"],
            transitionDuration: animate ? 200 : 0,
            transitionDelay: focused ? 0 : 100,
            transitionTimingFunction: "ease-out",
          },
        ]}
        numberOfLines={1}
      >
        {label}
      </Animated.Text>
    </Pressable>
  );
}

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const [barWidth, setBarWidth] = useState(0);
  // Transitions switch on only after the circle has been placed once, so it doesn't fly in on start.
  const [animate, setAnimate] = useState(false);
  const tabWidth = barWidth / state.routes.length;

  useEffect(() => {
    if (barWidth === 0 || animate) return;
    const frame = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(frame);
  }, [barWidth, animate]);

  // On Android the window resizes with the keyboard — hide the bar while typing.
  if (keyboardVisible && Platform.OS === "android") return null;

  return (
    <View
      style={[styles.container, { paddingBottom: Math.max(insets.bottom, 8) }]}
      onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
    >
      <Animated.View
        style={[
          styles.indicator,
          {
            opacity: barWidth > 0 ? 1 : 0,
            transform: [{ translateX: state.index * tabWidth + (tabWidth - CIRCLE_SIZE) / 2 }],
            transitionProperty: "transform",
            transitionDuration: animate ? SLIDE_MS : 0,
            transitionTimingFunction: EASE_OUT,
          },
        ]}
      />

      {state.routes.map((route, index) => {
        const tab = TABS[route.name] ?? { icon: "ellipse-outline", activeIcon: "ellipse" };
        const focused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        return (
          <TabItem
            key={route.key}
            label={tabLabel(route.name)}
            icon={tab.icon}
            activeIcon={tab.activeIcon}
            focused={focused}
            animate={animate}
            onPress={onPress}
            testID={`tab-${route.name}`}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: colors.paper,
    borderTopWidth: 2,
    borderTopColor: colors.border,
  },
  indicator: {
    position: "absolute",
    top: (TAB_HEIGHT - CIRCLE_SIZE) / 2,
    left: 0,
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 3px 0px ${colors.ink}`,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: TAB_HEIGHT,
  },
  icon: {
    width: 24,
    height: 24,
  },
  iconLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
