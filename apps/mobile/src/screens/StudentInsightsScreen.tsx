import React, { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, Text } from "react-native";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import { getCached, setCached } from "../services/cache";
import { ClayButton, ClayCard } from "../components/ClayUI";

type Payment = {
  id: string;
  status: string;
  amount?: number;
  createdAt?: string;
  exam?: { title?: string } | null;
};
export function StudentInsightsScreen({ mode }: { mode: "insights" | "payments" }) {
  const { palette, isMarathi, analytics, token, refreshResults } = useApp();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(
    async (force = false) => {
      if (!token) return;
      const cacheKey = "student_payments_v1";
      const cached = mode === "payments" ? getCached<Payment[]>(cacheKey, 20_000) : null;
      if (cached) {
        setPayments(cached.value);
        if (cached.fresh && !force) return;
      } else if (mode === "payments" || !analytics) {
        setLoading(true);
      }
      setError("");
      try {
        if (mode === "payments") {
          const data = await api.workspaceRequest<{ payments: Payment[] }>(
            token,
            "/api/student/payments",
          );
          const list = data.payments || [];
          setPayments(list);
          setCached(cacheKey, list);
        } else {
          await refreshResults();
        }
      } catch (e) {
        if (!cached) {
          setError(e instanceof Error ? e.message : "Unable to load this page.");
        }
      } finally {
        setLoading(false);
      }
    },
    [analytics, mode, token, refreshResults],
  );
  useEffect(() => {
    void load(false);
  }, [load]);
  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load(true)} />}
    >
      <Text style={{ color: palette.foreground, fontSize: 24, fontWeight: "900" }}>
        {mode === "payments"
          ? isMarathi
            ? "माझे पेमेंट्स"
            : "My payments"
          : isMarathi
            ? "प्रगती व रँक"
            : "Progress & ranks"}
      </Text>
      {!!error && (
        <ClayCard>
          <Text style={{ color: palette.danger }}>{error}</Text>
          <ClayButton title="Retry" onPress={() => void load(true)} />
        </ClayCard>
      )}
      {mode === "payments" ? (
        <>
          {!loading && !error && !payments.length && (
            <Text style={{ color: palette.mutedForeground }}>No payments found.</Text>
          )}
          {payments.map((p) => (
            <ClayCard key={p.id}>
              <Text style={{ color: palette.foreground, fontWeight: "800" }}>
                {p.exam?.title || "Payment"}
              </Text>
              <Text style={{ color: palette.mutedForeground }}>
                {p.status}
                {typeof p.amount === "number" ? " · ₹" + p.amount : ""}
              </Text>
            </ClayCard>
          ))}
        </>
      ) : (
        <>
          <Text style={{ color: palette.foreground, fontWeight: "800", fontSize: 18 }}>
            {isMarathi ? "विषयवार अचूकता" : "Subject accuracy"}
          </Text>
          {!analytics?.subjects?.length && (
            <Text style={{ color: palette.mutedForeground }}>
              Complete an exam to see your progress.
            </Text>
          )}
          {analytics?.subjects?.map((s) => (
            <ClayCard key={s.name}>
              <Text style={{ color: palette.foreground, fontWeight: "800" }}>{s.name}</Text>
              <Text style={{ color: palette.mutedForeground }}>
                {s.accuracy}% accuracy · {s.attempts} attempts
              </Text>
            </ClayCard>
          ))}
          <Text style={{ color: palette.foreground, fontWeight: "800", fontSize: 18 }}>
            {isMarathi ? "माझी रँक" : "My exam ranks"}
          </Text>
          {analytics?.results
            ?.filter((r) => r.rank != null)
            .map((r) => (
              <ClayCard key={r.id}>
                <Text style={{ color: palette.foreground, fontWeight: "800" }}>{r.title}</Text>
                <Text style={{ color: palette.mutedForeground }}>Rank {r.rank}</Text>
              </ClayCard>
            ))}
        </>
      )}
    </ScrollView>
  );
}
