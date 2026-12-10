import { stageArt, type ArtId } from "@/components/illustrations/Art";
import { type Avatar, getAvatar } from "@/data/avatars";
import { type CatStage, getStage } from "@/data/ranks";
import { useProfileStore } from "@/store/profileStore";

// The student's character is the cat from their avatar: Рыжик grows as Рыжик, Снежка as Снежка.
// Sparky's own art is used for the default avatar and for stages that have no art yet.

export interface MyCat {
  avatar: Avatar;
  /** «Рыжик», «Снежка»… */
  name: string;
  art: (stage: CatStage["id"]) => ArtId;
  /** «Кот с ноутбуком» or «Кошка с ноутбуком». */
  stageName: (stage: CatStage["id"]) => string;
}

export function myCat(avatarId: string | null | undefined): MyCat {
  const avatar = getAvatar(avatarId as Avatar["id"] | null);
  return {
    avatar,
    name: avatar.name,
    art: (stage) => stageArt(stage, avatar.id === "sparky" ? null : avatar.id),
    stageName: (stage) => (avatar.female ? getStage(stage).nameF : getStage(stage).name),
  };
}

export function useMyCat(): MyCat {
  return myCat(useProfileStore((s) => s.avatar));
}
