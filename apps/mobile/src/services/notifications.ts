import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

export const CHANNELS = {
  EXAMS: "mahaexam_exams",
  RESULTS: "mahaexam_results",
  UPDATES: "mahaexam_updates",
} as const;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function setupNotificationChannels() {
  if (Platform.OS !== "android") return;

  await Promise.all([
    Notifications.setNotificationChannelAsync(CHANNELS.EXAMS, {
      name: "Live Exams & Job Alerts",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#4F46E5",
    }),
    Notifications.setNotificationChannelAsync(CHANNELS.RESULTS, {
      name: "Results & Scorecards",
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: "#059669",
    }),
    Notifications.setNotificationChannelAsync(CHANNELS.UPDATES, {
      name: "App Auto-Updates",
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: "#EA580C",
    }),
  ]);
}

export async function getNotificationPermissionStatus(): Promise<boolean> {
  const perms = await Notifications.getPermissionsAsync();
  return perms.status === "granted";
}

export async function requestNotificationPermission(): Promise<boolean> {
  await setupNotificationChannels();
  const current = await Notifications.getPermissionsAsync();
  if (current.status === "granted") return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.status === "granted";
}

export async function showLocalNotification(params: {
  title: string;
  body: string;
  channelId?: string;
  tab?: string;
}) {
  const granted = await getNotificationPermissionStatus();
  if (!granted) return false;
  await setupNotificationChannels();

  await Notifications.scheduleNotificationAsync({
    content: {
      title: params.title,
      body: params.body,
      sound: true,
      data: { tab: params.tab || "notifications" },
      ...(Platform.OS === "android" ? { channelId: params.channelId || CHANNELS.EXAMS } : {}),
    },
    trigger: null,
  });
  return true;
}
