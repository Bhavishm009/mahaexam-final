import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from "react-native";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import { getCached, setCached } from "../services/cache";
import { ClayCard } from "../components/ClayUI";
import type { AdminStatsDto } from "@mahaexam/shared";

type AcademySummary = {
  counts: {
    students: number;
    batches: number;
    questions: number;
    upcomingExams: number;
    liveExams: number;
    completedExams: number;
  };
  averagePercentage: number;
  recentExams: { id: string; title: string; status: string; totalQuestions: number }[];
};

type ChartItem = { label: string; value: number };

export function StaffDashboardScreen() {
  const { user, token, palette, isMarathi } = useApp();
  const [platform, setPlatform] = useState<AdminStatsDto | null>(null);
  const [academy, setAcademy] = useState<AcademySummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const t = (en: string, mr: string) => (isMarathi ? mr : en);
  const isPlatform = user?.role === "SUPER_ADMIN";
  const cacheKey = `staff_dash:${user?.role || "staff"}`;

  const load = useCallback(
    async (force = false) => {
      if (!token) return;
      const cached = getCached<{ platform: AdminStatsDto | null; academy: AcademySummary | null }>(
        cacheKey,
        20_000,
      );
      if (cached) {
        setPlatform(cached.value.platform);
        setAcademy(cached.value.academy);
        if (cached.fresh && !force) return;
      } else {
        setLoading(true);
      }
      setError("");
      try {
        if (user?.role === "SUPER_ADMIN") {
          const data = await api.fetchAdminStats(token);
          setPlatform(data);
          setAcademy(null);
          setCached(cacheKey, { platform: data, academy: null });
        } else {
          const data = await api.workspaceRequest<AcademySummary>(token, "/api/coaching/dashboard");
          setAcademy(data);
          setPlatform(null);
          setCached(cacheKey, { platform: null, academy: data });
        }
      } catch (e) {
        if (!cached) {
          setPlatform(null);
          setAcademy(null);
          setError(e instanceof Error ? e.message : "Unable to load analytics.");
        }
      } finally {
        setLoading(false);
      }
    },
    [cacheKey, token, user?.role],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  const metrics: ChartItem[] = platform
    ? [
        { label: t("Users", "वापरकर्ते"), value: platform.users },
        { label: t("Students", "विद्यार्थी"), value: platform.students },
        { label: t("Academies", "अकॅडमी"), value: platform.organizations },
        { label: t("Exams", "परीक्षा"), value: platform.exams },
      ]
    : academy
      ? [
          { label: t("Students", "विद्यार्थी"), value: academy.counts.students },
          { label: t("Batches", "बॅचेस"), value: academy.counts.batches },
          { label: t("Questions", "प्रश्न"), value: academy.counts.questions },
          { label: t("Average score", "सरासरी गुण"), value: academy.averagePercentage },
        ]
      : [];

  function chart(title: string, items: ChartItem[]) {
    const max = Math.max(1, ...items.map((item) => item.value));
    return (
      <ClayCard>
        <View style={{ gap: 14 }}>
          <Text style={{ color: palette.foreground, fontSize: 17, fontWeight: "800" }}>
            {title}
          </Text>
          {items.map((item) => (
            <View
              key={item.label}
              accessible
              accessibilityLabel={item.label + ": " + item.value}
              style={{ gap: 5 }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: palette.mutedForeground, fontSize: 13 }}>{item.label}</Text>
                <Text style={{ color: palette.foreground, fontWeight: "800" }}>
                  {item.value.toLocaleString()}
                </Text>
              </View>
              <View
                style={{
                  height: 10,
                  backgroundColor: palette.muted,
                  borderRadius: 8,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    height: 10,
                    width: ((item.value / max) * 100 + "%") as `${number}%`,
                    backgroundColor: palette.primary,
                    borderRadius: 8,
                  }}
                />
              </View>
            </View>
          ))}
        </View>
      </ClayCard>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 28, gap: 14 }}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={() => void load(true)}
          tintColor={palette.primary}
        />
      }
    >
      <View style={{ gap: 4 }}>
        <Text style={{ color: palette.foreground, fontSize: 24, fontWeight: "900" }}>
          {isPlatform
            ? t("Platform analytics", "प्लॅटफॉर्म विश्लेषण")
            : user?.role === "TEACHER"
              ? t("Teaching analytics", "शिक्षक विश्लेषण")
              : t("Academy analytics", "अकॅडमी विश्लेषण")}
        </Text>
        <Text style={{ color: palette.mutedForeground, fontSize: 13 }}>
          {isPlatform
            ? t("Platform-wide overview", "संपूर्ण प्लॅटफॉर्मचा आढावा")
            : user?.role === "TEACHER"
              ? t("Your batches and created exams", "तुमच्या बॅचेस आणि तयार केलेल्या परीक्षा")
              : t("Your academy overview", "तुमच्या अकॅडमीचा आढावा")}
        </Text>
      </View>
      {loading && !metrics.length ? <ActivityIndicator color={palette.primary} /> : null}
      {error ? (
        <ClayCard>
          <Text style={{ color: palette.danger, fontWeight: "700" }}>
            {t("Analytics unavailable", "विश्लेषण उपलब्ध नाही")}
          </Text>
          <Text
            onPress={() => void load(true)}
            accessibilityRole="button"
            style={{ color: palette.primary, paddingVertical: 8 }}
          >
            {t("Try again", "पुन्हा प्रयत्न करा")}
          </Text>
        </ClayCard>
      ) : null}
      {metrics.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {metrics.map((metric) => (
            <View
              key={metric.label}
              style={{
                flexGrow: 1,
                flexBasis: "46%",
                backgroundColor: palette.surface,
                borderColor: palette.border,
                borderWidth: 1,
                borderRadius: 16,
                padding: 14,
                gap: 5,
              }}
            >
              <Text style={{ color: palette.primary, fontSize: 24, fontWeight: "900" }}>
                {metric.value.toLocaleString()}
                {metric.label === t("Average score", "सरासरी गुण") ? "%" : ""}
              </Text>
              <Text style={{ color: palette.mutedForeground, fontSize: 13, fontWeight: "700" }}>
                {metric.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {platform
        ? chart(t("Exam activity", "परीक्षा उपक्रम"), [
            { label: t("Results", "निकाल"), value: platform.results },
            {
              label: t("Active attempts (10 min)", "सक्रिय प्रयत्न (१० मिनिटे)"),
              value: platform.activeExamAttempts,
            },
          ])
        : null}
      {platform
        ? chart(t("Recent activity", "अलीकडील उपक्रम"), [
            {
              label: t("Recent logins (15 min)", "अलीकडील लॉगिन (१५ मिनिटे)"),
              value: platform.onlineUsers,
            },
            {
              label: t("Active attempts (10 min)", "सक्रिय प्रयत्न (१० मिनिटे)"),
              value: platform.activeExamAttempts,
            },
          ])
        : null}
      {academy
        ? chart(t("Exam status", "परीक्षा स्थिती"), [
            { label: t("Live", "सुरू"), value: academy.counts.liveExams },
            { label: t("Upcoming", "आगामी"), value: academy.counts.upcomingExams },
            { label: t("Completed", "पूर्ण"), value: academy.counts.completedExams },
          ])
        : null}
      {academy?.recentExams.length ? (
        <ClayCard>
          <View style={{ gap: 12 }}>
            <Text style={{ color: palette.foreground, fontSize: 17, fontWeight: "800" }}>
              {t("Recent exams", "अलीकडील परीक्षा")}
            </Text>
            {academy.recentExams.map((exam) => (
              <View
                key={exam.id}
                style={{ borderTopWidth: 1, borderColor: palette.border, paddingTop: 10, gap: 3 }}
              >
                <Text style={{ color: palette.foreground, fontWeight: "700" }}>{exam.title}</Text>
                <Text style={{ color: palette.mutedForeground, fontSize: 12 }}>
                  {exam.status} · {exam.totalQuestions} {t("questions", "प्रश्न")}
                </Text>
              </View>
            ))}
          </View>
        </ClayCard>
      ) : null}
    </ScrollView>
  );
}
