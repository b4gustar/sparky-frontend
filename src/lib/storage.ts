import AsyncStorage from "@react-native-async-storage/async-storage";
import type { StateStorage } from "zustand/middleware";

// Persisted stores are saved under "sparky-<name>".

const PREFIX = "sparky-";

export function persistKey(name: string): string {
  return `${PREFIX}${name}`;
}

export const sparkyStorage: StateStorage = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: (key) => AsyncStorage.removeItem(key),
};
