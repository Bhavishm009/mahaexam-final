import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import type { UserDto } from "@mahaexam/shared";

const KEY_TOKEN = "mahaexam_jwt_token";
const KEY_USER = "mahaexam_user_json";
const KEY_PERMS = "mahaexam_perms_json";
const KEY_LANG = "mahaexam_lang";
const KEY_THEME = "mahaexam_theme_mode";
const KEY_REDUCED_MOTION = "mahaexam_reduced_motion";
const KEY_SEEN_NOTIFS = "mahaexam_seen_notifs";
const KEY_INSTALL_KEY = "mahaexam_install_key";
const KEY_NOTIF_PROMPTED = "mahaexam_notif_prompted";
const KEY_SEEN_BROADCASTS = "mahaexam_seen_broadcasts";

export const storage = {
  async getToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(KEY_TOKEN);
    } catch {
      return AsyncStorage.getItem(KEY_TOKEN);
    }
  },

  async setToken(token: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(KEY_TOKEN, token);
    } catch {
      await AsyncStorage.setItem(KEY_TOKEN, token);
    }
  },

  async saveSession(token: string, user: UserDto, permissions: string[]): Promise<void> {
    await Promise.all([
      this.setToken(token),
      AsyncStorage.setItem(KEY_USER, JSON.stringify(user)),
      AsyncStorage.setItem(KEY_PERMS, JSON.stringify(permissions)),
    ]);
  },

  async getSession(): Promise<{
    token: string | null;
    user: UserDto | null;
    permissions: string[];
  }> {
    const [token, rawUser, rawPerms] = await Promise.all([
      this.getToken(),
      AsyncStorage.getItem(KEY_USER),
      AsyncStorage.getItem(KEY_PERMS),
    ]);
    let user: UserDto | null = null;
    let permissions: string[] = [];
    try {
      if (rawUser) user = JSON.parse(rawUser);
      if (rawPerms) permissions = JSON.parse(rawPerms);
    } catch {}
    return { token, user, permissions };
  },

  async clearSession(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(KEY_TOKEN).catch(() => {}),
      AsyncStorage.multiRemove([KEY_TOKEN, KEY_USER, KEY_PERMS]),
    ]);
  },

  async getLanguage(): Promise<"mr" | "en"> {
    const v = await AsyncStorage.getItem(KEY_LANG);
    return v === "en" ? "en" : "mr";
  },

  async setLanguage(lang: "mr" | "en"): Promise<void> {
    await AsyncStorage.setItem(KEY_LANG, lang);
  },

  async getThemeMode(): Promise<"SYSTEM" | "LIGHT" | "DARK"> {
    const v = await AsyncStorage.getItem(KEY_THEME);
    if (v === "LIGHT" || v === "DARK") return v;
    return "SYSTEM";
  },

  async setThemeMode(mode: "SYSTEM" | "LIGHT" | "DARK"): Promise<void> {
    await AsyncStorage.setItem(KEY_THEME, mode);
  },

  async getReducedMotion(): Promise<boolean> {
    return (await AsyncStorage.getItem(KEY_REDUCED_MOTION)) === "true";
  },

  async setReducedMotion(val: boolean): Promise<void> {
    await AsyncStorage.setItem(KEY_REDUCED_MOTION, val ? "true" : "false");
  },

  async getSeenNotificationIds(): Promise<Set<string>> {
    try {
      const raw = await AsyncStorage.getItem(KEY_SEEN_NOTIFS);
      return new Set(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      return new Set();
    }
  },

  async addSeenNotificationIds(ids: string[]): Promise<void> {
    if (!ids.length) return;
    const existing = await this.getSeenNotificationIds();
    for (const id of ids) existing.add(id);
    const trimmed = Array.from(existing).slice(-200);
    await AsyncStorage.setItem(KEY_SEEN_NOTIFS, JSON.stringify(trimmed));
  },

  async getOrCreateInstallKey(): Promise<string> {
    let existing: string | null = null;
    try {
      existing = await SecureStore.getItemAsync(KEY_INSTALL_KEY);
    } catch {
      existing = await AsyncStorage.getItem(KEY_INSTALL_KEY);
    }
    if (existing && /^MahaInstall\[[A-Za-z0-9_-]{8,80}\]$/.test(existing)) {
      return existing;
    }
    const rand = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;
    const created = `MahaInstall[${rand}]`;
    try {
      await SecureStore.setItemAsync(KEY_INSTALL_KEY, created);
    } catch {
      await AsyncStorage.setItem(KEY_INSTALL_KEY, created);
    }
    return created;
  },

  async wasNotifPrompted(): Promise<boolean> {
    return (await AsyncStorage.getItem(KEY_NOTIF_PROMPTED)) === "true";
  },

  async markNotifPrompted(): Promise<void> {
    await AsyncStorage.setItem(KEY_NOTIF_PROMPTED, "true");
  },

  async getSeenBroadcastIds(): Promise<Set<string>> {
    try {
      const raw = await AsyncStorage.getItem(KEY_SEEN_BROADCASTS);
      return new Set(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      return new Set();
    }
  },

  async addSeenBroadcastIds(ids: string[]): Promise<void> {
    if (!ids.length) return;
    const existing = await this.getSeenBroadcastIds();
    for (const id of ids) existing.add(id);
    await AsyncStorage.setItem(
      KEY_SEEN_BROADCASTS,
      JSON.stringify(Array.from(existing).slice(-100)),
    );
  },
};
