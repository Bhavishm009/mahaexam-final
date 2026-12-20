import React, { useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { FileText } from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import { ClayButton, ClayCard } from "./ClayUI";

export function ContentPublisher() {
  const { palette, token, isMarathi } = useApp();
  const [kind, setKind] = useState<"jobs" | "blogs">("jobs");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const change = (key: string, value: string) => setFields((old) => ({ ...old, [key]: value }));
  const inputs =
    kind === "jobs"
      ? [
          ["title", "Job title"],
          ["department", "Department"],
          ["vacancies", "Vacancies"],
          ["qualification", "Qualification"],
          ["lastDate", "Last date (YYYY-MM-DD)"],
          ["officialUrl", "Official link"],
          ["description", "Description"],
        ]
      : [
          ["title", "Blog title"],
          ["category", "Category"],
          ["content", "Article"],
        ];

  async function publish() {
    if (!token || busy) return;
    if (
      !fields.title?.trim() ||
      !(kind === "jobs"
        ? fields.department?.trim() && fields.description?.trim()
        : fields.content?.trim())
    ) {
      Alert.alert(
        "Missing information",
        kind === "jobs"
          ? "Enter a title, department and description."
          : "Enter a title and article.",
      );
      return;
    }
    Alert.alert("Publish content?", "This will make the content available to users.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Publish",
        onPress: async () => {
          setBusy(true);
          try {
            const payload =
              kind === "jobs"
                ? {
                    ...fields,
                    titleMr: fields.titleMr || fields.title,
                    departmentMr: fields.department,
                    qualificationMr: fields.qualification || "",
                    descriptionMr: fields.description,
                    status: "ACTIVE",
                    notifyStudents: false,
                  }
                : {
                    ...fields,
                    titleMr: fields.titleMr || fields.title,
                    contentMr: fields.content,
                    category: fields.category || "Preparation Tips",
                    published: true,
                    authorName: "MahaExam Editorial Team",
                  };
            await api.publishEditorialContent(token, kind, payload);
            setFields({});
            Alert.alert("Published", kind === "jobs" ? "Job alert published." : "Blog published.");
          } catch (error) {
            Alert.alert("Publish failed", String(error));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  }
  return (
    <ClayCard>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <FileText size={20} color={palette.primary} />
        <Text style={{ color: palette.foreground, fontWeight: "800", fontSize: 16 }}>
          {isMarathi ? "सामग्री प्रकाशन" : "Content publisher"}
        </Text>
      </View>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
        {(["jobs", "blogs"] as const).map((item) => (
          <Pressable
            key={item}
            disabled={busy}
            onPress={() => {
              if (item !== kind) {
                setKind(item);
                setFields({});
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: item === kind }}
            style={{
              flex: 1,
              padding: 12,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: item === kind ? palette.primary : palette.border,
              backgroundColor: item === kind ? palette.primaryContainer : "transparent",
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontWeight: "700",
                color: item === kind ? palette.primary : palette.foreground,
              }}
            >
              {item === "jobs" ? "Job alert" : "Blog"}
            </Text>
          </Pressable>
        ))}
      </View>
      {[...inputs, ["titleMr", "Marathi title (optional)"]].map(([key, label]) => (
        <View key={key} style={{ marginBottom: 10 }}>
          <Text
            style={{
              color: palette.mutedForeground,
              fontSize: 13,
              fontWeight: "700",
              marginBottom: 4,
            }}
          >
            {label}
          </Text>
          <TextInput
            value={fields[key] || ""}
            onChangeText={(value) => change(key, value)}
            multiline={key === "description" || key === "content"}
            style={{
              color: palette.foreground,
              borderWidth: 1,
              borderColor: palette.border,
              borderRadius: 12,
              backgroundColor: palette.background,
              padding: 12,
              minHeight: key === "description" || key === "content" ? 90 : 44,
              textAlignVertical: "top",
            }}
          />
        </View>
      ))}
      <ClayButton title="Publish" onPress={publish} loading={busy} />
    </ClayCard>
  );
}
