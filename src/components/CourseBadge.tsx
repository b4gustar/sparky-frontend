import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { colors, fonts } from "@/constants/theme";
import { COURSE_LOGOS } from "@/data/courseLogos";
import { Course, CourseId } from "@/types/learning";

type BadgeCourse = Pick<Course, "badge" | "color" | "textColor"> & { id?: string };

/** Colored sticker tile with the program's logo (Python, Telegram, Figma…); letters as a fallback. */
export function CourseBadge({ course, size = 44 }: { course: BadgeCourse; size?: number }) {
  const logo = course.id ? COURSE_LOGOS[course.id as CourseId] : undefined;
  const fontSize = size * (course.badge.length > 2 ? 0.3 : 0.4);
  const mark = Math.round(size * 0.58);
  return (
    <View
      style={[
        styles.badge,
        { width: size, height: size, borderRadius: size * 0.3, backgroundColor: course.color, borderWidth: size >= 40 ? 2 : 1.5 },
      ]}
      accessibilityLabel={logo?.kind === "brand" ? logo.title : course.badge}
    >
      {logo?.kind === "brand" ? (
        <Svg width={mark} height={mark} viewBox="0 0 24 24">
          <Path d={logo.path} fill={course.textColor} />
        </Svg>
      ) : logo?.kind === "icon" ? (
        <MaterialCommunityIcons name={logo.name} size={mark} color={course.textColor} />
      ) : (
        <Text
          style={[styles.label, { color: course.textColor, fontSize, lineHeight: fontSize * 1.25 }]}
          numberOfLines={1}
          allowFontScaling={false}
        >
          {course.badge}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontFamily: fonts.monoBold,
  },
});
