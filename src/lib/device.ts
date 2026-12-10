import * as Crypto from "expo-crypto";

import { useFamilyStore } from "@/store/familyStore";

// Устройство ребёнка: id и секрет создаются один раз. По ним сервер узнаёт семью (бот родителя)
// и считает бесплатные вопросы наставнику, когда Clerk не включён.

export function identity() {
  const s = useFamilyStore.getState();
  if (s.familyId && s.familySecret) return { id: s.familyId, secret: s.familySecret };
  const id = Crypto.randomUUID();
  const secret = `${Crypto.randomUUID()}${Crypto.randomUUID()}`.replace(/-/g, "");
  s.setIdentity(id, secret);
  return { id, secret };
}
