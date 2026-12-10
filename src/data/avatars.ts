import type { ArtId } from "@/components/illustrations/Art";

// Ready-made cat avatars for the first launch (Spark_TZ 4.2): Sparky himself and 12 friends.

export type AvatarId =
  | "sparky"
  | "01"
  | "02"
  | "03"
  | "04"
  | "05"
  | "06"
  | "07"
  | "08"
  | "09"
  | "10"
  | "11"
  | "12";

export interface Avatar {
  id: AvatarId;
  name: string;
  art: ArtId;
  /** Ring color behind the cat. */
  color: string;
  /** A girl cat: «кошка-ученица», «золотая кошка» on the rank screens. */
  female?: boolean;
}

export const AVATARS: Avatar[] = [
  { id: "sparky", name: "Sparky", art: "avatar-sparky", color: "#FFD9A8" },
  { id: "01", name: "Рыжик", art: "avatar-01", color: "#CFE3FF" },
  { id: "02", name: "Снежка", art: "avatar-02", color: "#FFD6E4", female: true },
  { id: "03", name: "Диджей", art: "avatar-03", color: "#E3E0DA" },
  { id: "04", name: "Бусинка", art: "avatar-04", color: "#FFEFB0", female: true },
  { id: "05", name: "Геймер", art: "avatar-05", color: "#D5E4FF" },
  { id: "06", name: "Профессор", art: "avatar-06", color: "#E6E1F5" },
  { id: "07", name: "Веснушка", art: "avatar-07", color: "#D8F0D2", female: true },
  { id: "08", name: "Кепка", art: "avatar-08", color: "#FFE2B8" },
  { id: "09", name: "Пилот", art: "avatar-09", color: "#FFE0C7" },
  { id: "10", name: "Лео", art: "avatar-10", color: "#E5DBFF" },
  { id: "11", name: "Звёздочка", art: "avatar-11", color: "#FFF1C4", female: true },
  { id: "12", name: "Уголёк", art: "avatar-12", color: "#FFD3CC" },
];

export function getAvatar(id: AvatarId | null | undefined): Avatar {
  return AVATARS.find((a) => a.id === id) ?? AVATARS[0];
}
