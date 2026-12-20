import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Check } from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import { invalidateCache } from "../services/cache";
import { ClayButton, ClayCard } from "../components/ClayUI";

type Choice = { id: string; name?: string; title?: string; questionText?: string };
export type CoachingEditorKind = "batches" | "invites" | "questions" | "exams";

export function CoachingEditor({
  kind,
  onSaved,
}: {
  kind: CoachingEditorKind;
  onSaved: () => void;
}) {
  const { palette, token } = useApp();
  const [fields, setFields] = useState<Record<string, string>>({
    durationMinutes: "25",
    marks: "1",
    negativeMarks: "0",
  });
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [qStatus, setQStatus] = useState<"PUBLISHED" | "DRAFT">("PUBLISHED");
  const [choices, setChoices] = useState<Choice[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [correct, setCorrect] = useState(0);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const set = (key: string, value: string) => setFields((old) => ({ ...old, [key]: value }));
  useEffect(() => {
    if (!token || kind === "batches") return;
    const path =
      kind === "invites"
        ? "/api/coaching/batches"
        : kind === "questions"
          ? "/api/questions/bank"
          : "/api/coaching/questions";
    const key = kind === "invites" ? "batches" : kind === "questions" ? "subjects" : "questions";
    setLoading(true);
    api
      .workspaceRequest<Record<string, Choice[]>>(token, path)
      .then((data) => setChoices(data[key] || []))
      .catch((e) => setError(e instanceof Error ? e.message : "Unable to load options."))
      .finally(() => setLoading(false));
  }, [kind, token]);
  function toggle(id: string) {
    setSelected((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : kind === "exams" ? [...old, id] : [id],
    );
  }
  async function save() {
    if (!token) return;
    let body: Record<string, unknown>;
    if (kind === "batches") {
      if (!fields.name?.trim()) {
        setError("Enter a batch name.");
        return;
      }
      body = { name: fields.name.trim() };
    } else if (kind === "invites") {
      body = { name: fields.name?.trim() || undefined, batchId: selected[0] };
    } else if (kind === "questions") {
      const options = [0, 1, 2, 3].map((i) => fields["option" + i]?.trim() || "");
      if (
        !fields.questionText?.trim() ||
        !fields.explanation?.trim() ||
        !selected[0] ||
        options.some((x) => !x)
      ) {
        setError("Enter a question, subject, four options and an explanation.");
        return;
      }
      body = {
        questionText: fields.questionText.trim(),
        questionTextMr: fields.questionTextMr?.trim() || undefined,
        explanation: fields.explanation.trim(),
        subjectId: selected[0],
        options,
        correctIndex: correct,
        difficulty,
        marks: Number(fields.marks || 1),
        negativeMarks: Number(fields.negativeMarks || 0),
        status: qStatus,
      };
    } else {
      const duration = Number(fields.durationMinutes);
      if (
        !fields.title?.trim() ||
        !fields.examType?.trim() ||
        !selected.length ||
        !Number.isInteger(duration) ||
        duration < 1
      ) {
        setError("Enter a title, exam type, duration and select at least one question.");
        return;
      }
      body = {
        title: fields.title.trim(),
        examType: fields.examType.trim(),
        durationMinutes: duration,
        description: fields.description || "",
        questionIds: selected,
        status: "DRAFT",
        sendNotification: false,
      };
    }
    setBusy(true);
    setError("");
    try {
      await api.workspaceRequest(token, "/api/coaching/" + kind, "POST", body);
      invalidateCache("portal:");
      invalidateCache("staff_dash:");
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }
  const labels: Record<CoachingEditorKind, string> = {
    batches: "batch",
    invites: "invitation",
    questions: "question draft",
    exams: "exam draft",
  };
  const keys =
    kind === "batches" || kind === "invites"
      ? ["name"]
      : kind === "questions"
        ? [
            "questionText",
            "questionTextMr",
            "option0",
            "option1",
            "option2",
            "option3",
            "explanation",
            "marks",
            "negativeMarks",
          ]
        : ["title", "examType", "durationMinutes", "description"];
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12 }}
    >
      <Text style={{ color: palette.foreground, fontSize: 23, fontWeight: "900" }}>
        Add {labels[kind]}
      </Text>
      {keys.map((key) => (
        <View key={key} style={{ gap: 5 }}>
          <Text style={{ color: palette.mutedForeground, fontWeight: "700" }}>
            {key
              .replace(/([A-Z])/g, " $1")
              .replace(/option(\d)/, (_, n) => "Option " + (Number(n) + 1))}
          </Text>
          <TextInput
            value={fields[key] || ""}
            onChangeText={(v) => set(key, v)}
            keyboardType={
              ["durationMinutes", "marks", "negativeMarks"].includes(key) ? "numeric" : "default"
            }
            multiline={["questionText", "questionTextMr", "explanation", "description"].includes(
              key,
            )}
            style={{
              color: palette.foreground,
              backgroundColor: palette.surface,
              borderWidth: 1,
              borderColor: palette.border,
              borderRadius: 12,
              padding: 12,
              minHeight: 44,
            }}
          />
          {kind === "questions" && key.startsWith("option") && (
            <Pressable
              onPress={() => setCorrect(Number(key.slice(-1)))}
              accessibilityRole="radio"
              accessibilityState={{ checked: correct === Number(key.slice(-1)) }}
              style={{ minHeight: 40, justifyContent: "center" }}
            >
              <Text style={{ color: palette.primary, fontWeight: "700" }}>
                {correct === Number(key.slice(-1)) ? "● Correct answer" : "○ Mark as correct"}
              </Text>
            </Pressable>
          )}
        </View>
      ))}
      {kind === "questions" && (
        <View style={{ gap: 8 }}>
          <Text style={{ color: palette.mutedForeground, fontWeight: "700" }}>
            Difficulty & Status
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(["EASY", "MEDIUM", "HARD"] as const).map((d) => (
              <Pressable
                key={d}
                onPress={() => setDifficulty(d)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 10,
                  backgroundColor: difficulty === d ? palette.primary : palette.surface,
                  borderWidth: 1,
                  borderColor: difficulty === d ? palette.primary : palette.border,
                }}
              >
                <Text
                  style={{
                    color: difficulty === d ? "#FFFFFF" : palette.foreground,
                    fontWeight: "700",
                  }}
                >
                  {d}
                </Text>
              </Pressable>
            ))}
            {(["PUBLISHED", "DRAFT"] as const).map((st) => (
              <Pressable
                key={st}
                onPress={() => setQStatus(st)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 10,
                  backgroundColor: qStatus === st ? palette.primaryContainer : palette.surface,
                  borderWidth: 1,
                  borderColor: qStatus === st ? palette.primary : palette.border,
                }}
              >
                <Text
                  style={{
                    color: qStatus === st ? palette.primary : palette.foreground,
                    fontWeight: "700",
                  }}
                >
                  {st}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      {kind !== "batches" && (
        <>
          <Text style={{ color: palette.foreground, fontWeight: "800", fontSize: 17 }}>
            {kind === "questions"
              ? "Select subject"
              : kind === "invites"
                ? "Select batch (optional)"
                : "Select questions"}
          </Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search options"
            placeholderTextColor={palette.mutedForeground}
            style={{
              color: palette.foreground,
              borderWidth: 1,
              borderColor: palette.border,
              borderRadius: 12,
              padding: 12,
            }}
          />
          {!loading && !choices.length && (
            <Text style={{ color: palette.mutedForeground }}>No options available.</Text>
          )}
          {choices
            .filter((c) =>
              (c.name || c.title || c.questionText || "")
                .toLowerCase()
                .includes(search.toLowerCase()),
            )
            .map((c) => (
              <Pressable key={c.id} onPress={() => toggle(c.id)} style={{ minHeight: 44 }}>
                <ClayCard padding={12}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text style={{ flex: 1, color: palette.foreground }}>
                      {c.name || c.title || c.questionText}
                    </Text>
                    {selected.includes(c.id) && <Check color={palette.primary} size={20} />}
                  </View>
                </ClayCard>
              </Pressable>
            ))}
        </>
      )}
      {!!error && <Text style={{ color: palette.danger }}>{error}</Text>}
      <ClayButton title="Save" loading={busy} onPress={save} />
    </ScrollView>
  );
}
