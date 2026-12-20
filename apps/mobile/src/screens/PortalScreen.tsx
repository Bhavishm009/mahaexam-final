import { StaffDashboardScreen } from "./StaffDashboardScreen";
import React, { useCallback, useEffect, useImperativeHandle, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  CheckCircle2,
  ChevronDown,
  CircleMinus,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import { toolIcons, toolLabels, toolsForRole, type ToolKey } from "../services/workspace-tools";
import { ClayButton, ClayCard } from "../components/ClayUI";
import { UpdatesScreen } from "./UpdatesScreen";
import { CoachingEditor, type CoachingEditorKind } from "./CoachingEditor";

type Row = Record<string, unknown>;
const routes: Partial<Record<ToolKey, [string, string[]]>> = {
  blogs: ["/api/admin/blogs", ["blogs"]],
  jobs: ["/api/admin/jobs", ["jobAlerts", "jobs"]],
  users: ["/api/admin/users", ["users"]],
  organizations: ["/api/admin/organizations", ["organizations"]],
  globalExams: ["/api/admin/global-exams", ["exams"]],
  questions: ["/api/coaching/questions", ["questions"]],
  analytics: ["/api/coaching/analytics", ["rows", "analytics"]],
  payments: ["/api/admin/payments", ["payments"]],
  finance: ["/api/admin/payments", ["payments"]],
  plans: ["/api/admin/plans", ["plans"]],
  seo: ["/api/admin/seo", ["settings", "pages"]],
  logs: ["/api/admin/logs", ["logs"]],
  students: ["/api/coaching/students", ["students"]],
  teachers: ["/api/coaching/teachers", ["teachers"]],
  batches: ["/api/coaching/batches", ["batches"]],
  invites: ["/api/coaching/invites", ["invites"]],
  exams: ["/api/coaching/exams", ["exams"]],
  results: ["/api/coaching/analytics", ["rows"]],
};

function rowTitle(row: Row) {
  const exam = row.exam as Row | undefined;
  return String(
    row.title ||
      row.name ||
      row.questionText ||
      exam?.title ||
      row.label ||
      row.route ||
      row.action ||
      "Record",
  );
}
function rowSummary(row: Row) {
  return [row.role, row.category, row.department, row.district, row.examType, row.difficulty]
    .filter((x) => typeof x === "string" && x.length > 0)
    .join(" · ");
}
function extractRows(data: Row, keys: string[]): Row[] {
  for (const key of keys) if (Array.isArray(data[key])) return data[key] as Row[];
  return [];
}

export type PortalHandle = { goBack: () => boolean };
export function PortalScreen({
  tool,

  ref,
}: {
  tool?: ToolKey | null;
  onMenu: () => void;
  ref?: React.Ref<PortalHandle>;
}) {
  const { user, token, palette, isMarathi } = useApp();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [published, setPublished] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<Row | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [actionRow, setActionRow] = useState<Row | null>(null);
  const [changing, setChanging] = useState(false);
  const allowed = toolsForRole(user?.role);
  const visibleTool = tool && allowed.includes(tool) ? tool : null;
  const label = (key: ToolKey) => toolLabels[key][isMarathi ? 1 : 0];
  const admin = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";
  const editable = visibleTool === "blogs" || visibleTool === "jobs";
  const coachingQuestion = visibleTool === "questions" && !admin;
  const manageRow =
    editable || coachingQuestion || (visibleTool === "globalExams" && user?.role === "SUPER_ADMIN");
  const route =
    visibleTool === "finance" && !admin
      ? (["/api/coaching/payout-account", ["account"]] as [string, string[]])
      : visibleTool === "analytics" && admin
        ? (["/api/admin/analytics", ["summary"]] as [string, string[]])
        : visibleTool === "questions" && admin
          ? (["/api/questions/bank", ["questions"]] as [string, string[]])
          : visibleTool
            ? routes[visibleTool]
            : undefined;
  const coachingCreate =
    visibleTool === "batches" ||
    visibleTool === "invites" ||
    visibleTool === "questions" ||
    visibleTool === "exams";
  const routePath = route?.[0];
  const rowKeys = route?.[1]?.join(",") || "";

  const load = useCallback(async () => {
    if (!token || !routePath) return;
    setLoading(true);
    setError("");
    try {
      const data = await api.workspaceRequest<Row>(token, routePath);
      if (routePath === "/api/admin/analytics") {
        const metrics = [
          "students",
          "coaching",
          "exams",
          "completedResults",
          "averagePercent",
          "passPercentage",
        ];
        setRows(
          metrics
            .filter((k) => typeof data[k] === "number")
            .map((k) => ({ id: k, title: k.replace(/([A-Z])/g, " $1"), value: data[k] })),
        );
      } else if (routePath === "/api/coaching/payout-account") {
        const account = data.account as Row | null;
        setRows(
          account
            ? [
                {
                  id: "account",
                  title: account.accountName || "Payout account",
                  status: account.status,
                  description: account.kycStatus,
                },
              ]
            : [],
        );
      } else setRows(extractRows(data, rowKeys.split(",")));
    } catch (e) {
      setRows([]);
      setError(e instanceof Error ? e.message : "Unable to load this list.");
    } finally {
      setLoading(false);
    }
  }, [token, routePath, rowKeys]);

  useEffect(() => {
    setRows([]);
    setSearch("");
    setEditing(null);
    setSelected(null);
    setActionRow(null);
    setReadOnly(false);
    setCreating(false);
    setError("");
    void load();
  }, [visibleTool, load]);

  function edit(row: Row | "new", viewOnly = false) {
    setReadOnly(viewOnly);
    const item = row === "new" ? {} : row;
    const keys =
      visibleTool === "blogs"
        ? [
            "title",
            "titleMr",
            "category",
            "excerpt",
            "content",
            "contentMr",
            "authorName",
            "imageUrl",
          ]
        : coachingQuestion
          ? ["questionText", "questionTextMr", "difficulty", "marks", "negativeMarks", "status"]
          : visibleTool === "globalExams"
            ? ["title", "description", "examType", "durationMinutes", "status"]
            : [
                "title",
                "titleMr",
                "department",
                "departmentMr",
                "qualification",
                "qualificationMr",
                "vacancies",
                "lastDate",
                "officialUrl",
                "notificationPdf",
                "description",
                "descriptionMr",
                "salaryRange",
                "ageLimit",
                "selectionProcess",
                "imageUrl",
                "examSlug",
                "statusColor",
                "status",
              ];
    setFields(
      Object.fromEntries(keys.map((k) => [k, String(item[k] ?? (k === "status" ? "ACTIVE" : ""))])),
    );
    setPublished(row !== "new" && row.published === true);
    setEditing(row);
  }
  async function save() {
    if (
      !token ||
      !visibleTool ||
      !manageRow ||
      !(coachingQuestion ? fields.questionText?.trim() : fields.title?.trim()) ||
      (coachingQuestion &&
        (!Number.isFinite(Number(fields.marks)) ||
          Number(fields.marks) <= 0 ||
          !Number.isFinite(Number(fields.negativeMarks)) ||
          Number(fields.negativeMarks) < 0)) ||
      (visibleTool === "blogs" && !fields.content?.trim()) ||
      (visibleTool === "jobs" && (!fields.department?.trim() || !fields.description?.trim())) ||
      (visibleTool === "globalExams" &&
        (!Number.isFinite(Number(fields.durationMinutes)) || Number(fields.durationMinutes) < 1))
    ) {
      setError(isMarathi ? "आवश्यक माहिती भरा." : "Complete the required fields.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const id = editing !== "new" ? editing?.id : undefined;
      const body = {
        ...fields,
        ...(id ? { id } : {}),
        ...(visibleTool === "blogs" ? { published } : { notifyStudents: false }),
      };
      await api.workspaceRequest(
        token,
        coachingQuestion
          ? "/api/coaching/questions/" + encodeURIComponent(String(id))
          : "/api/admin/" + (visibleTool === "globalExams" ? "global-exams" : visibleTool),
        coachingQuestion || visibleTool === "globalExams"
          ? "PATCH"
          : id && visibleTool === "jobs"
            ? "PUT"
            : "POST",
        body,
      );
      setEditing(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }
  function openDetails(row: Row) {
    setActionRow(null);
    if (manageRow) edit(row, true);
    else setSelected(row);
  }

  function isActive(row: Row) {
    return visibleTool === "blogs"
      ? row.published === true
      : coachingQuestion
        ? row.status === "PUBLISHED"
        : visibleTool === "globalExams"
          ? row.status === "LIVE"
          : row.status === "ACTIVE";
  }

  async function toggleContent(row: Row) {
    if (!token || !visibleTool || !manageRow || !row.id || changing) return;
    const active = !isActive(row);
    setActionRow(null);
    setChanging(true);
    setError("");
    try {
      if (visibleTool === "blogs") {
        await api.workspaceRequest(token, "/api/admin/blogs", "POST", {
          ...row,
          published: active,
        });
      } else if (coachingQuestion) {
        await api.workspaceRequest(
          token,
          "/api/coaching/questions/" + encodeURIComponent(String(row.id)),
          "PATCH",
          {
            questionText: row.questionText,
            questionTextMr: row.questionTextMr,
            difficulty: row.difficulty,
            marks: row.marks,
            negativeMarks: row.negativeMarks,
            status: active ? "PUBLISHED" : "DRAFT",
          },
        );
      } else if (visibleTool === "globalExams") {
        await api.workspaceRequest(token, "/api/admin/global-exams", "PATCH", {
          id: row.id,
          status: active ? "LIVE" : "DRAFT",
          sendNotification: false,
        });
      } else {
        await api.workspaceRequest(token, "/api/admin/jobs", "PUT", {
          ...row,
          status: active ? "ACTIVE" : "INACTIVE",
        });
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to change status.");
    } finally {
      setChanging(false);
    }
  }

  function remove(row: Row) {
    if (!token || !visibleTool || !manageRow) return;
    setActionRow(null);
    Alert.alert(
      isMarathi ? "नोंद हटवायची?" : "Delete this entry?",
      rowTitle(row) +
        (visibleTool === "globalExams"
          ? "\nExams with attempts or purchases are archived."
          : coachingQuestion
            ? "\nThis question will be archived."
            : ""),
      [
        { text: isMarathi ? "रद्द करा" : "Cancel", style: "cancel" },
        {
          text: coachingQuestion
            ? isMarathi
              ? "संग्रहित करा"
              : "Archive"
            : isMarathi
              ? "हटवा"
              : "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.workspaceRequest(
                token,
                coachingQuestion
                  ? "/api/coaching/questions/" + encodeURIComponent(String(row.id))
                  : "/api/admin/" +
                      (visibleTool === "globalExams" ? "global-exams" : visibleTool) +
                      "?id=" +
                      encodeURIComponent(String(row.id)),
                "DELETE",
              );
              await load();
            } catch (e) {
              setError(e instanceof Error ? e.message : "Delete failed.");
            }
          },
        },
      ],
    );
  }

  useImperativeHandle(ref, () => ({
    goBack() {
      if (creating) {
        setCreating(false);
        return true;
      }
      if (editing) {
        if (!readOnly && editing !== "new") edit(editing, true);
        else {
          setEditing(null);
          setError("");
        }
        return true;
      }
      if (selected) {
        setSelected(null);
        return true;
      }
      return false;
    },
  }));
  if (visibleTool === "releases") return <UpdatesScreen />;
  if (creating && coachingCreate && visibleTool)
    return (
      <CoachingEditor
        kind={visibleTool as CoachingEditorKind}
        onSaved={() => {
          setCreating(false);
          void load();
        }}
      />
    );
  if (!visibleTool) return <StaffDashboardScreen />;

  if (editing) {
    const keys = Object.keys(fields);
    return (
      <ScrollView
        key={String(editing === "new" ? "new" : editing.id) + (readOnly ? "-details" : "-edit")}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 10 }}
      >
        <Text style={{ fontSize: 22, fontWeight: "900", color: palette.foreground }}>
          {readOnly
            ? String(fields.title || fields.questionText || label(visibleTool))
            : editing === "new"
              ? (isMarathi ? "जोडा" : "Add") + " " + label(visibleTool)
              : (isMarathi ? "संपादित करा" : "Edit") + " " + label(visibleTool)}
        </Text>
        {keys
          .filter(
            (key) =>
              key !== "statusColor" &&
              (!readOnly || (fields[key] && key !== "title" && key !== "questionText")),
          )
          .map((key) => (
            <View key={key} style={{ gap: 5 }}>
              <Text style={{ color: palette.mutedForeground, fontWeight: "700" }}>
                {key.replace(/([A-Z])/g, " $1")}
              </Text>
              {readOnly ? (
                <Text
                  selectable
                  style={{ color: palette.foreground, fontSize: 16, lineHeight: 23 }}
                >
                  {fields[key]}
                </Text>
              ) : key === "status" ? (
                <StatusSelect
                  value={fields.status || ""}
                  options={
                    coachingQuestion
                      ? ["PUBLISHED", "DRAFT", "ARCHIVED"]
                      : visibleTool === "globalExams"
                        ? ["LIVE", "DRAFT", "SCHEDULED", "ARCHIVED"]
                        : ["ACTIVE", "INACTIVE", "CLOSED"]
                  }
                  onChange={(status) => setFields((old) => ({ ...old, status }))}
                />
              ) : (
                <TextInput
                  value={fields[key]}
                  onChangeText={(v) => setFields((old) => ({ ...old, [key]: v }))}
                  multiline={["content", "contentMr", "description", "descriptionMr"].includes(key)}
                  style={{
                    borderWidth: 1,
                    borderColor: palette.border,
                    borderRadius: 12,
                    color: palette.foreground,
                    backgroundColor: palette.surface,
                    padding: 12,
                    minHeight: 44,
                  }}
                />
              )}
            </View>
          ))}
        {coachingQuestion && readOnly && editing !== "new" && Array.isArray(editing.options) && (
          <ClayCard>
            <Text style={{ color: palette.foreground, fontWeight: "800" }}>
              {isMarathi ? "पर्याय" : "Answer options"}
            </Text>
            {(editing.options as Row[]).map((option, index) => (
              <Text
                key={String(option.id || index)}
                style={{
                  color: option.isCorrect ? palette.primary : palette.mutedForeground,
                  marginTop: 6,
                }}
              >
                {index + 1}. {String(option.optionText || "")}
                {option.isCorrect ? " ✓" : ""}
              </Text>
            ))}
            {!!editing.explanation && (
              <Text style={{ color: palette.foreground, marginTop: 10 }}>
                {String(editing.explanation)}
              </Text>
            )}
          </ClayCard>
        )}
        {visibleTool === "blogs" && readOnly && (
          <Text style={{ color: palette.mutedForeground }}>
            {published ? (isMarathi ? "प्रकाशित" : "Published") : isMarathi ? "मसुदा" : "Draft"}
          </Text>
        )}
        {visibleTool === "blogs" && !readOnly && (
          <Pressable
            onPress={() => setPublished(!published)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: published }}
            style={{ minHeight: 44, justifyContent: "center" }}
          >
            <Text style={{ color: palette.primary, fontWeight: "800" }}>
              {published ? "☑ Published" : "☐ Publish"}
            </Text>
          </Pressable>
        )}
        {!!error && <Text style={{ color: palette.danger }}>{error}</Text>}
        {readOnly ? (
          <ClayButton
            title={isMarathi ? "संपादित करा" : "Edit"}
            onPress={() => setReadOnly(false)}
          />
        ) : (
          <ClayButton title={isMarathi ? "जतन करा" : "Save"} loading={saving} onPress={save} />
        )}
      </ScrollView>
    );
  }

  if (selected)
    return (
      <ScrollView
        key={String(selected.id || "detail")}
        contentContainerStyle={{ padding: 16, gap: 12 }}
      >
        <Text style={{ color: palette.foreground, fontSize: 22, fontWeight: "900" }}>
          {rowTitle(selected)}
        </Text>
        <ClayCard>
          {[
            ...(visibleTool === "users" || visibleTool === "students" || visibleTool === "teachers"
              ? ["role", "email", "phone"]
              : []),
            "status",
            "category",
            "department",
            "district",
            "examType",
            "difficulty",
            "value",
            "description",
            "content",
            "explanation",
            "durationMinutes",
            "totalQuestions",
            "code",
          ].map((key) =>
            typeof selected[key] === "string" || typeof selected[key] === "number" ? (
              <View key={key} style={{ marginBottom: 12 }}>
                <Text style={{ color: palette.mutedForeground, fontWeight: "700" }}>
                  {key.replace(/([A-Z])/g, " $1")}
                </Text>
                <Text style={{ color: palette.foreground, marginTop: 3 }}>
                  {String(selected[key])}
                </Text>
              </View>
            ) : null,
          )}
        </ClayCard>
        {editable && (
          <ClayButton
            title={isMarathi ? "संपादित करा" : "Edit"}
            onPress={() => {
              edit(selected);
              setSelected(null);
            }}
          />
        )}
      </ScrollView>
    );

  const filtered = rows.filter((r) => rowTitle(r).toLowerCase().includes(search.toLowerCase()));
  const canAdd = (coachingCreate && !admin) || editable;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        key={visibleTool}
        contentContainerStyle={{ padding: 16, paddingBottom: canAdd ? 96 : 24, gap: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      >
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={isMarathi ? "शोधा" : "Search list"}
          placeholderTextColor={palette.mutedForeground}
          style={{
            borderWidth: 1,
            borderColor: palette.border,
            borderRadius: 13,
            color: palette.foreground,
            backgroundColor: palette.surface,
            padding: 12,
          }}
        />
        {!!error && (
          <ClayCard>
            <Text style={{ color: palette.danger }}>{error}</Text>
            <ClayButton title="Retry" onPress={load} />
          </ClayCard>
        )}
        {!loading && !error && filtered.length === 0 && (
          <Text style={{ color: palette.mutedForeground }}>
            {isMarathi ? "नोंदी उपलब्ध नाहीत." : "No matching records."}
          </Text>
        )}
        {changing && <ActivityIndicator color={palette.primary} />}
        {!loading && !error && (
          <Text style={{ color: palette.mutedForeground, fontSize: 13 }}>
            {filtered.length} {isMarathi ? "नोंदी" : "records"}
          </Text>
        )}
        {filtered.map((row, i) => {
          const title = rowTitle(row);
          const status =
            visibleTool === "blogs"
              ? row.published === true
                ? "Published"
                : "Draft"
              : typeof row.status === "string"
                ? row.status
                : typeof row.isActive === "boolean"
                  ? row.isActive
                    ? "Active"
                    : "Inactive"
                  : "";
          const subtitle = rowSummary(row);
          return (
            <View
              key={String(row.id || i)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: palette.surface,
                borderWidth: 1,
                borderColor: palette.border,
                borderRadius: 16,
                overflow: "hidden",
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={title + (status ? ", " + status : "")}
                accessibilityHint={
                  isMarathi
                    ? "तपशीलांसाठी टॅप करा. पर्यायांसाठी दाबून ठेवा."
                    : "Tap for details. Hold for options."
                }
                accessibilityActions={[
                  { name: "more", label: isMarathi ? "पर्याय" : "More options" },
                ]}
                onAccessibilityAction={(e) => {
                  if (e.nativeEvent.actionName === "more") setActionRow(row);
                }}
                onPress={() => openDetails(row)}
                onLongPress={() => setActionRow(row)}
                delayLongPress={450}
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  padding: 14,
                  minHeight: 78,
                }}
              >
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 13,
                    backgroundColor: palette.primaryContainer,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {React.createElement(toolIcons[visibleTool], {
                    size: 20,
                    color: palette.primary,
                  })}
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text
                    numberOfLines={2}
                    style={{ color: palette.foreground, fontWeight: "800", fontSize: 16 }}
                  >
                    {title}
                  </Text>
                  {!!subtitle && (
                    <Text
                      numberOfLines={1}
                      style={{ color: palette.mutedForeground, fontSize: 13 }}
                    >
                      {subtitle}
                    </Text>
                  )}
                  {!!status && (
                    <View
                      style={{
                        alignSelf: "flex-start",
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 20,
                        backgroundColor:
                          status.toUpperCase() === "ACTIVE" ||
                          status === "Published" ||
                          status === "LIVE"
                            ? palette.primaryContainer
                            : palette.background,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "800",
                          color:
                            status.toUpperCase() === "ACTIVE" ||
                            status === "Published" ||
                            status === "LIVE"
                              ? palette.primary
                              : palette.mutedForeground,
                        }}
                      >
                        {status}
                      </Text>
                    </View>
                  )}
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={(isMarathi ? "पर्याय " : "Options for ") + title}
                onPress={() => setActionRow(row)}
                onLongPress={() => setActionRow(row)}
                style={{ width: 44, minHeight: 48, alignItems: "center", justifyContent: "center" }}
              >
                <MoreHorizontal size={21} color={palette.mutedForeground} />
              </Pressable>
            </View>
          );
        })}
        <Modal
          visible={!!actionRow}
          transparent
          animationType="fade"
          onRequestClose={() => setActionRow(null)}
        >
          <View
            style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.38)" }}
          >
            <Pressable
              accessibilityLabel="Close options"
              onPress={() => setActionRow(null)}
              style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }}
            />
            <View
              style={{
                backgroundColor: palette.surface,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                padding: 20,
                paddingBottom: 32,
                gap: 4,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 4,
                  borderRadius: 2,
                  alignSelf: "center",
                  backgroundColor: palette.border,
                  marginBottom: 12,
                }}
              />
              <Text
                numberOfLines={2}
                style={{
                  color: palette.foreground,
                  fontSize: 19,
                  fontWeight: "900",
                  marginBottom: 8,
                }}
              >
                {actionRow ? rowTitle(actionRow) : ""}
              </Text>
              {actionRow && (
                <>
                  <Pressable
                    onPress={() => openDetails(actionRow)}
                    style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 }}
                  >
                    <Eye size={20} color={palette.primary} />
                    <Text style={{ color: palette.foreground, fontWeight: "700" }}>
                      {isMarathi ? "तपशील पहा" : "View details"}
                    </Text>
                  </Pressable>
                  {manageRow && (
                    <>
                      <Pressable
                        onPress={() => {
                          const row = actionRow;
                          setActionRow(null);
                          edit(row);
                        }}
                        style={{
                          minHeight: 48,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 12,
                        }}
                      >
                        <Pencil size={20} color={palette.primary} />
                        <Text style={{ color: palette.foreground, fontWeight: "700" }}>
                          {isMarathi ? "संपादित करा" : "Edit"}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => void toggleContent(actionRow)}
                        style={{
                          minHeight: 48,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 12,
                        }}
                      >
                        {isActive(actionRow) ? (
                          <CircleMinus size={20} color={palette.primary} />
                        ) : (
                          <CheckCircle2 size={20} color={palette.primary} />
                        )}
                        <Text style={{ color: palette.foreground, fontWeight: "700" }}>
                          {isActive(actionRow)
                            ? isMarathi
                              ? "निष्क्रिय करा"
                              : "Set inactive"
                            : isMarathi
                              ? "सक्रिय करा"
                              : "Set active"}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => remove(actionRow)}
                        style={{
                          minHeight: 48,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 12,
                        }}
                      >
                        <Trash2 size={20} color={palette.danger} />
                        <Text style={{ color: palette.danger, fontWeight: "700" }}>
                          {coachingQuestion
                            ? isMarathi
                              ? "संग्रहित करा"
                              : "Archive"
                            : isMarathi
                              ? "हटवा"
                              : "Delete"}
                        </Text>
                      </Pressable>
                    </>
                  )}
                </>
              )}
              <Pressable
                onPress={() => setActionRow(null)}
                style={{ minHeight: 48, justifyContent: "center", alignItems: "center" }}
              >
                <Text style={{ color: palette.mutedForeground, fontWeight: "700" }}>
                  {isMarathi ? "रद्द करा" : "Cancel"}
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </ScrollView>
      {canAdd && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isMarathi ? "जोडा" : "Add"}
          onPress={() => {
            if (editable) edit("new");
            else setCreating(true);
          }}
          style={({ pressed }) => ({
            position: "absolute",
            right: 20,
            bottom: 20,
            width: 56,
            height: 56,
            borderRadius: 28,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: palette.primary,
            opacity: pressed ? 0.8 : 1,
            elevation: 5,
            shadowColor: "#000",
            shadowOpacity: 0.2,
            shadowRadius: 5,
            shadowOffset: { width: 0, height: 3 },
          })}
        >
          <Plus size={26} color="#FFFFFF" />
        </Pressable>
      )}
    </View>
  );
}

function StatusSelect({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  const { palette, isMarathi } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={{
          minHeight: 48,
          paddingHorizontal: 14,
          borderWidth: 1,
          borderColor: palette.border,
          borderRadius: 12,
          backgroundColor: palette.surface,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Text style={{ color: palette.foreground, fontWeight: "700" }}>
          {value || (isMarathi ? "स्थिती निवडा" : "Select status")}
        </Text>
        <ChevronDown size={20} color={palette.mutedForeground} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            padding: 24,
            backgroundColor: "rgba(0,0,0,0.4)",
          }}
        >
          <Pressable
            onPress={() => setOpen(false)}
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
          />
          <View style={{ backgroundColor: palette.surface, borderRadius: 18, padding: 16 }}>
            <Text
              style={{
                color: palette.foreground,
                fontSize: 18,
                fontWeight: "800",
                marginBottom: 8,
              }}
            >
              {isMarathi ? "स्थिती निवडा" : "Select status"}
            </Text>
            {Array.from(new Set([value, ...options].filter(Boolean))).map((option) => (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ selected: option === value }}
                onPress={() => {
                  onChange(option);
                  setOpen(false);
                }}
                style={{
                  minHeight: 48,
                  justifyContent: "center",
                  paddingHorizontal: 10,
                  borderRadius: 10,
                  backgroundColor: option === value ? palette.primaryContainer : "transparent",
                }}
              >
                <Text
                  style={{
                    color: option === value ? palette.primary : palette.foreground,
                    fontWeight: "700",
                  }}
                >
                  {option}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}
