import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View } from "react-native";
import { Check, Plus, Trash2 } from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import { invalidateCache } from "../services/cache";
import { ClayButton, ClayCard } from "./ClayUI";

interface LinkedQuestionRow {
  id: string;
  questionId: string;
  questionOrder: number;
  question: {
    id: string;
    questionText: string;
    difficulty?: string;
    subject?: { name?: string } | null;
  };
}

interface BankQuestion {
  id: string;
  questionText: string;
  difficulty?: string;
  subject?: { name?: string } | null;
}

export function ExamQuestionsPanel({ examId }: { examId: string }) {
  const { token, palette, isMarathi } = useApp();
  const [linked, setLinked] = useState<LinkedQuestionRow[]>([]);
  const [bank, setBank] = useState<BankQuestion[]>([]);
  const [picking, setPicking] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token || !examId) return;
    setLoading(true);
    setError("");
    try {
      const data = await api.workspaceRequest<{ exam?: { questions?: LinkedQuestionRow[] } }>(
        token,
        `/api/admin/global-exams/${encodeURIComponent(examId)}/questions`,
      );
      setLinked(data.exam?.questions || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load exam questions.");
    } finally {
      setLoading(false);
    }
  }, [examId, token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function openPicker() {
    if (!token) return;
    setPicking(true);
    setSelectedIds([]);
    if (bank.length > 0) return;
    try {
      const data = await api.workspaceRequest<{ questions?: BankQuestion[] }>(
        token,
        "/api/questions/bank",
      );
      setBank(data.questions || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load question bank.");
    }
  }

  async function attachSelected() {
    if (!token || !selectedIds.length || busy) return;
    setBusy(true);
    setError("");
    try {
      await api.workspaceRequest(
        token,
        `/api/admin/global-exams/${encodeURIComponent(examId)}/questions`,
        "POST",
        { questionIds: selectedIds },
      );
      invalidateCache("portal:");
      setPicking(false);
      setSelectedIds([]);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to link questions.");
    } finally {
      setBusy(false);
    }
  }

  function unlink(questionId: string) {
    if (!token || busy) return;
    Alert.alert(
      isMarathi ? "प्रश्न काढायचा?" : "Remove question from exam?",
      isMarathi ? "हा प्रश्न बँकेत कायम राहील." : "The question remains safe in the bank.",
      [
        { text: isMarathi ? "रद्द करा" : "Cancel", style: "cancel" },
        {
          text: isMarathi ? "काढा" : "Remove",
          style: "destructive",
          onPress: async () => {
            setBusy(true);
            try {
              await api.workspaceRequest(
                token,
                `/api/admin/global-exams/${encodeURIComponent(examId)}/questions?questionId=${encodeURIComponent(questionId)}`,
                "DELETE",
              );
              invalidateCache("portal:");
              await load();
            } catch (e) {
              setError(e instanceof Error ? e.message : "Failed to remove question.");
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  }

  const linkedIds = new Set(linked.map((x) => x.questionId));
  const candidates = bank.filter(
    (q) => !linkedIds.has(q.id) && q.questionText.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <ClayCard>
      <View style={{ gap: 10 }}>
        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <Text style={{ color: palette.foreground, fontWeight: "800", fontSize: 16 }}>
            {isMarathi
              ? `जोडलेले प्रश्न (${linked.length})`
              : `Linked questions (${linked.length})`}
          </Text>
          <Pressable
            onPress={() => (picking ? setPicking(false) : void openPicker())}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 10,
              backgroundColor: palette.primaryContainer,
            }}
          >
            <Plus size={15} color={palette.primary} />
            <Text style={{ color: palette.primary, fontWeight: "800", fontSize: 12 }}>
              {picking ? (isMarathi ? "बंद करा" : "Close") : isMarathi ? "प्रश्न जोडा" : "Add"}
            </Text>
          </Pressable>
        </View>
        {!!error && <Text style={{ color: palette.danger, fontSize: 13 }}>{error}</Text>}
        {picking && (
          <View style={{ gap: 8, paddingTop: 4 }}>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={isMarathi ? "प्रश्न बँकेतून शोधा" : "Search question bank"}
              placeholderTextColor={palette.mutedForeground}
              style={{
                borderWidth: 1,
                borderColor: palette.border,
                borderRadius: 10,
                padding: 10,
                color: palette.foreground,
                backgroundColor: palette.background,
              }}
            />
            {candidates.slice(0, 20).map((q) => {
              const checked = selectedIds.includes(q.id);
              return (
                <Pressable
                  key={q.id}
                  onPress={() =>
                    setSelectedIds((old) =>
                      old.includes(q.id) ? old.filter((id) => id !== q.id) : [...old, q.id],
                    )
                  }
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    padding: 10,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: checked ? palette.primary : palette.border,
                    backgroundColor: checked ? palette.primaryContainer : palette.background,
                  }}
                >
                  <Text
                    numberOfLines={2}
                    style={{ flex: 1, color: palette.foreground, fontSize: 13 }}
                  >
                    {q.questionText}
                  </Text>
                  {checked && <Check size={16} color={palette.primary} />}
                </Pressable>
              );
            })}
            <ClayButton
              title={
                selectedIds.length
                  ? `${isMarathi ? "जोडा" : "Link"} (${selectedIds.length})`
                  : isMarathi
                    ? "प्रश्न निवडा"
                    : "Select questions"
              }
              disabled={!selectedIds.length}
              loading={busy}
              onPress={() => void attachSelected()}
            />
          </View>
        )}
        {loading ? (
          <ActivityIndicator color={palette.primary} />
        ) : (
          linked.slice(0, 30).map((item, idx) => (
            <View
              key={item.id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                paddingVertical: 6,
                borderTopWidth: idx === 0 ? 0 : 1,
                borderTopColor: palette.border,
              }}
            >
              <Text style={{ flex: 1, color: palette.foreground, fontSize: 13 }}>
                {idx + 1}. {item.question?.questionText || ""}
              </Text>
              <Pressable onPress={() => unlink(item.questionId)} style={{ padding: 6 }}>
                <Trash2 size={16} color={palette.danger} />
              </Pressable>
            </View>
          ))
        )}
      </View>
    </ClayCard>
  );
}
