import type { MainTab } from "../context/AppContext";

const destinations: Record<string, MainTab> = {
  home: "home",
  exams: "exams",
  exam: "exams",
  results: "results",
  result: "results",
  jobs: "jobs",
  blogs: "jobs",
  notifications: "notifications",
  profile: "profile",
  settings: "settings",
  updates: "updates",
  download: "updates",
  app_update: "updates",
};

export function notificationDestination(data: unknown): MainTab | null {
  if (!data || typeof data !== "object") return null;
  const fields = data as Record<string, unknown>;
  for (const value of [fields.tab, fields.route, fields.url, fields.link]) {
    if (typeof value !== "string") continue;
    const parts = value.toLowerCase().split(/[?#]/)[0].split("/").filter(Boolean);
    const destination = parts.find((part) =>
      Object.prototype.hasOwnProperty.call(destinations, part),
    );
    if (destination) return destinations[destination];
  }
  return null;
}
