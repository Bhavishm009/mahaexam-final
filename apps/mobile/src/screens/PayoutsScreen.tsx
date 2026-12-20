import React, { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import { getCached, invalidateCache, setCached } from "../services/cache";
import { ClayButton, ClayCard } from "../components/ClayUI";

interface PayoutAccount {
  id: string;
  organizationId: string;
  accountName: string;
  accountEmail: string;
  status: string;
  kycStatus: string;
  organization?: { id: string; name: string } | null;
}

interface TransferRow {
  id: string;
  status: string;
  coachingShare: number;
  organization?: { id: string; name: string } | null;
  payment?: { orderId?: string; amountPaise?: number } | null;
}

interface PayoutData {
  totals: { gross: number; platform: number; coaching: number; paidCount: number };
  accounts: PayoutAccount[];
  transfers: TransferRow[];
}

export function PayoutsScreen() {
  const { token, palette, isMarathi } = useApp();
  const [data, setData] = useState<PayoutData | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(
    async (force = false) => {
      if (!token) return;
      const cacheKey = "admin_payouts_v1";
      const cached = getCached<PayoutData>(cacheKey, 20_000);
      if (cached) {
        setData(cached.value);
        if (cached.fresh && !force) return;
      } else {
        setLoading(true);
      }
      setError("");
      try {
        const res = await api.workspaceRequest<PayoutData>(token, "/api/admin/coaching-payouts");
        setData(res);
        setCached(cacheKey, res);
      } catch (e) {
        if (!cached) {
          setError(e instanceof Error ? e.message : "Unable to load coaching payouts.");
        }
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  async function approveAccount(organizationId: string) {
    if (!token || busyId) return;
    setBusyId(organizationId);
    setError("");
    setMessage("");
    try {
      await api.workspaceRequest(
        token,
        `/api/admin/coaching-payouts/${encodeURIComponent(organizationId)}/approve`,
        "POST",
      );
      invalidateCache("admin_payouts_v1");
      setMessage(isMarathi ? "KYC व पेआउट खाते मंजूर झाले." : "Payout account approved.");
      await load(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Approval failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function processTransfer(transferId: string) {
    if (!token || busyId) return;
    setBusyId(transferId);
    setError("");
    setMessage("");
    try {
      await api.workspaceRequest(
        token,
        `/api/admin/coaching-payouts/${encodeURIComponent(transferId)}/process`,
        "POST",
      );
      invalidateCache("admin_payouts_v1");
      setMessage(isMarathi ? "पेआउट ट्रान्सफर प्रक्रिया पूर्ण." : "Transfer processed.");
      await load(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Transfer failed.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 28, gap: 14 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load(true)} />}
    >
      <Text style={{ color: palette.foreground, fontSize: 22, fontWeight: "900" }}>
        {isMarathi ? "कोचिंग पेआउट्स व KYC" : "Coaching payouts & KYC"}
      </Text>
      {!!error && (
        <ClayCard>
          <Text style={{ color: palette.danger, fontWeight: "700" }}>{error}</Text>
          <ClayButton title="Retry" onPress={() => void load(true)} />
        </ClayCard>
      )}
      {!!message && (
        <ClayCard>
          <Text style={{ color: palette.primary, fontWeight: "700" }}>{message}</Text>
        </ClayCard>
      )}
      {data?.totals && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {[
            [isMarathi ? "एकूण कलेक्शन" : "Gross", `₹${data.totals.gross.toFixed(0)}`],
            [isMarathi ? "प्लॅटफॉर्म हिस्सा" : "Platform", `₹${data.totals.platform.toFixed(0)}`],
            [isMarathi ? "कोचिंग हिस्सा" : "Coaching", `₹${data.totals.coaching.toFixed(0)}`],
            [isMarathi ? "सफल पेमेंट्स" : "Paid orders", String(data.totals.paidCount)],
          ].map(([label, val]) => (
            <View key={label} style={{ flexGrow: 1, minWidth: 140 }}>
              <ClayCard>
                <Text style={{ color: palette.mutedForeground, fontSize: 12, fontWeight: "700" }}>
                  {label}
                </Text>
                <Text
                  style={{
                    color: palette.foreground,
                    fontSize: 20,
                    fontWeight: "900",
                    marginTop: 4,
                  }}
                >
                  {val}
                </Text>
              </ClayCard>
            </View>
          ))}
        </View>
      )}
      <Text style={{ color: palette.foreground, fontSize: 17, fontWeight: "800" }}>
        {isMarathi ? "पेआउट खाती" : "Academy payout accounts"}
      </Text>
      {!loading && !data?.accounts?.length && (
        <Text style={{ color: palette.mutedForeground }}>
          {isMarathi ? "कोणतेही पेआउट खाते नाही." : "No payout accounts submitted yet."}
        </Text>
      )}
      {data?.accounts?.map((acc) => (
        <ClayCard key={acc.id}>
          <View style={{ gap: 6 }}>
            <Text style={{ color: palette.foreground, fontWeight: "800", fontSize: 16 }}>
              {acc.organization?.name || acc.accountName}
            </Text>
            <Text style={{ color: palette.mutedForeground, fontSize: 13 }}>
              {acc.accountName} · {acc.accountEmail}
            </Text>
            <Text style={{ color: palette.primary, fontSize: 12, fontWeight: "700" }}>
              {`${acc.status} · KYC: ${acc.kycStatus}`}
            </Text>
            {acc.status !== "ACTIVE" && (
              <ClayButton
                title={isMarathi ? "खाते मंजूर करा (Approve)" : "Approve Payout Account"}
                loading={busyId === acc.organizationId}
                onPress={() => void approveAccount(acc.organizationId)}
              />
            )}
          </View>
        </ClayCard>
      ))}
      <Text style={{ color: palette.foreground, fontSize: 17, fontWeight: "800", marginTop: 4 }}>
        {isMarathi ? "पेआउट ट्रान्सफर्स" : "Marketplace transfers"}
      </Text>
      {!loading && !data?.transfers?.length && (
        <Text style={{ color: palette.mutedForeground }}>
          {isMarathi ? "कोणतेही ट्रान्सफर प्रलंबित नाही." : "No coaching transfers found."}
        </Text>
      )}
      {data?.transfers?.map((tr) => (
        <ClayCard key={tr.id}>
          <View style={{ gap: 6 }}>
            <Text style={{ color: palette.foreground, fontWeight: "800" }}>
              {tr.organization?.name || "Academy"} · ₹{Number(tr.coachingShare || 0).toFixed(2)}
            </Text>
            <Text style={{ color: palette.mutedForeground, fontSize: 13 }}>
              {`${tr.status}${tr.payment?.orderId ? ` · ${tr.payment.orderId}` : ""}`}
            </Text>
            {tr.status !== "SETTLED" && tr.status !== "PROCESSED" && (
              <ClayButton
                title={isMarathi ? "पेआउट पाठवा" : "Process Transfer"}
                loading={busyId === tr.id}
                onPress={() => void processTransfer(tr.id)}
              />
            )}
          </View>
        </ClayCard>
      ))}
    </ScrollView>
  );
}
