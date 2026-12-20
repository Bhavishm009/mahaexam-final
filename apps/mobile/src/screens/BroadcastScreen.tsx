import React, { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, Text, TextInput, View, Pressable } from "react-native";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import { getCached, setCached } from "../services/cache";
import { ClayButton, ClayCard } from "../components/ClayUI";

interface PushStats {
  activeSubscriptions: number;
  totalSubscriptions: number;
  studentSubscriptions: number;
  vapidConfigured: boolean;
}

export function BroadcastScreen() {
  const { token, palette, isMarathi } = useApp();
  const [stats, setStats] = useState<PushStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("/exams");
  const [target, setTarget] = useState<"all" | "students" | "me">("all");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const loadStats = useCallback(
    async (force = false) => {
      if (!token) return;
      const cacheKey = "admin_push_stats_v1";
      const cached = getCached<PushStats>(cacheKey, 20_000);
      if (cached) {
        setStats(cached.value);
        if (cached.fresh && !force) return;
      } else {
        setLoading(true);
      }
      setError("");
      try {
        const res = await api.workspaceRequest<{ stats: PushStats }>(
          token,
          "/api/admin/push-notification",
        );
        if (res.stats) {
          setStats(res.stats);
          setCached(cacheKey, res.stats);
        }
      } catch (e) {
        if (!cached) {
          setError(e instanceof Error ? e.message : "Unable to load push stats.");
        }
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    void loadStats(false);
  }, [loadStats]);

  async function send() {
    if (!token || sending) return;
    if (!title.trim() || !body.trim()) {
      setError(isMarathi ? "शीर्षक आणि संदेश भरा." : "Title and message body are required.");
      return;
    }
    setSending(true);
    setError("");
    setFeedback("");
    try {
      const res = await api.workspaceRequest<{ message?: string }>(
        token,
        "/api/admin/push-notification",
        "POST",
        {
          title: title.trim(),
          body: body.trim(),
          url: url.trim() || "/",
          target,
        },
      );
      setFeedback(
        res.message || (isMarathi ? "पुश सूचना पाठवली गेली!" : "Notification broadcast sent."),
      );
      setTitle("");
      setBody("");
      void loadStats(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Broadcast failed.");
    } finally {
      setSending(false);
    }
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 16, paddingBottom: 28, gap: 14 }}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={() => void loadStats(true)} />
      }
    >
      <Text style={{ color: palette.foreground, fontSize: 22, fontWeight: "900" }}>
        {isMarathi ? "पुश सूचना प्रसारण" : "Push notification broadcast"}
      </Text>
      {stats && (
        <ClayCard>
          <Text style={{ color: palette.foreground, fontWeight: "800", marginBottom: 6 }}>
            {isMarathi ? "सब्सक्राइबर आकडेवारी" : "Subscriber reach"}
          </Text>
          <Text style={{ color: palette.mutedForeground }}>
            {`Active devices: ${stats.activeSubscriptions} · Students: ${stats.studentSubscriptions} · Total: ${stats.totalSubscriptions}`}
          </Text>
          <Text
            style={{
              color: stats.vapidConfigured ? palette.primary : palette.danger,
              fontSize: 12,
              fontWeight: "700",
              marginTop: 6,
            }}
          >
            {stats.vapidConfigured ? "Web/Device Push Ready" : "VAPID / Push keys not configured"}
          </Text>
        </ClayCard>
      )}
      <ClayCard>
        <View style={{ gap: 10 }}>
          <Text style={{ color: palette.mutedForeground, fontWeight: "700" }}>
            {isMarathi ? "लक्ष्य गट" : "Target audience"}
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(
              [
                ["all", isMarathi ? "सर्व वापरकर्ते" : "All users"],
                ["students", isMarathi ? "विद्यार्थी" : "Students"],
                ["me", isMarathi ? "फक्त मला" : "Test me"],
              ] as const
            ).map(([val, lbl]) => {
              const selected = target === val;
              return (
                <Pressable
                  key={val}
                  onPress={() => setTarget(val)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 12,
                    backgroundColor: selected ? palette.primary : palette.background,
                    borderWidth: 1,
                    borderColor: selected ? palette.primary : palette.border,
                  }}
                >
                  <Text
                    style={{ color: selected ? "#FFFFFF" : palette.foreground, fontWeight: "700" }}
                  >
                    {lbl}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ color: palette.mutedForeground, fontWeight: "700" }}>
            {isMarathi ? "शीर्षक" : "Title"}
          </Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="New Live Mock Test Available"
            placeholderTextColor={palette.mutedForeground}
            style={{
              borderWidth: 1,
              borderColor: palette.border,
              borderRadius: 12,
              padding: 12,
              color: palette.foreground,
              backgroundColor: palette.surface,
              minHeight: 44,
            }}
          />
          <Text style={{ color: palette.mutedForeground, fontWeight: "700" }}>
            {isMarathi ? "संदेश" : "Message"}
          </Text>
          <TextInput
            value={body}
            onChangeText={setBody}
            multiline
            placeholder="Attempt Police Bharti Mock Test now..."
            placeholderTextColor={palette.mutedForeground}
            style={{
              borderWidth: 1,
              borderColor: palette.border,
              borderRadius: 12,
              padding: 12,
              color: palette.foreground,
              backgroundColor: palette.surface,
              minHeight: 84,
            }}
          />
          <Text style={{ color: palette.mutedForeground, fontWeight: "700" }}>
            {isMarathi ? "लिंक मार्ग" : "Target link"}
          </Text>
          <TextInput
            value={url}
            onChangeText={setUrl}
            placeholder="/exams"
            placeholderTextColor={palette.mutedForeground}
            style={{
              borderWidth: 1,
              borderColor: palette.border,
              borderRadius: 12,
              padding: 12,
              color: palette.foreground,
              backgroundColor: palette.surface,
              minHeight: 44,
            }}
          />
          {!!error && <Text style={{ color: palette.danger, fontWeight: "700" }}>{error}</Text>}
          {!!feedback && (
            <Text style={{ color: palette.primary, fontWeight: "700" }}>{feedback}</Text>
          )}
          <ClayButton
            title={isMarathi ? "सूचना पाठवा" : "Send Broadcast"}
            loading={sending}
            onPress={() => void send()}
          />
        </View>
      </ClayCard>
    </ScrollView>
  );
}
