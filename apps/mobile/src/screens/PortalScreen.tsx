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
import { getCached, invalidateCache, setCached } from "../services/cache";
import { toolIcons, toolLabels, toolsForRole, type ToolKey } from "../services/workspace-tools";
import { ClayButton, ClayCard } from "../components/ClayUI";
import { ExamQuestionsPanel } from "../components/ExamQuestionsPanel";
import { UpdatesScreen } from "./UpdatesScreen";
import { StaffDashboardScreen } from "./StaffDashboardScreen";
import { CoachingEditor, type CoachingEditorKind } from "./CoachingEditor";
import { BroadcastScreen } from "./BroadcastScreen";
import { PayoutsScreen } from "./PayoutsScreen";
import {
  getDefaultFieldValues,
  getFieldKeys,
  getSelectOptions,
  getToolCapabilities,
  isRowActive,
  MULTILINE_FIELDS,
  NUMERIC_FIELDS,
  resolveToolRoute,
  type Row,
} from "./portal-config";

function rowTitle(row: Row) {
  const exam = row.exam as Row | undefined;
  return String(
    row.title ||
      row.name ||
      row.questionText ||
      row.accountName ||
      exam?.title ||
      row.label ||
      row.route ||
      row.action ||
      "Record",
  );
}

function rowSummary(row: Row) {
  return [
    row.role,
    row.email,
    row.category,
    row.department,
    row.district,
    row.examType,
    row.difficulty,
    row.accountEmail,
  ]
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
  const { user, token, palette, isMarathi, refreshExams } = useApp();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [flagOn, setFlagOn] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<Row | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [actionRow, setActionRow] = useState<Row | null>(null);
  const [changing, setChanging] = useState(false);

  const allowed = toolsForRole(user?.role);
  const visibleTool = tool && allowed.includes(tool) ? tool : null;
  const label = (key: ToolKey) => toolLabels[key][isMarathi ? 1 : 0];
  const admin = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";
  const caps = getToolCapabilities(visibleTool, user?.role);
  const route = resolveToolRoute(visibleTool, admin);
  const routePath = route?.[0];
  const rowKeys = route?.[1]?.join(",") || "";
  const cacheKey = routePath ? `portal:${user?.role || "staff"}:${routePath}` : "";

  const load = useCallback(
    async (force = false) => {
      if (!token || !routePath || !cacheKey) return;
      const cached = getCached<Row[]>(cacheKey, 30_000);
      if (cached) {
        setRows(cached.value);
        if (cached.fresh && !force) return;
      } else {
        setLoading(true);
      }
      setError("");
      try {
        const data = await api.workspaceRequest<Row>(token, routePath);
        let parsed: Row[];
        if (routePath === "/api/admin/analytics") {
          const metrics = [
            "students",
            "coaching",
            "exams",
            "completedResults",
            "averagePercent",
            "passPercentage",
          ];
          parsed = metrics
            .filter((k) => typeof data[k] === "number")
            .map((k) => ({ id: k, title: k.replace(/([A-Z])/g, " $1"), value: data[k] }));
        } else if (routePath === "/api/coaching/payout-account") {
          const account = data.account as Row | null;
          parsed = account
            ? [
                {
                  id: account.id || "account",
                  accountName: account.accountName || "Payout account",
                  accountEmail: account.accountEmail || "",
                  status: account.status,
                  kycStatus: account.kycStatus,
                  description: `KYC: ${account.kycStatus || "PENDING"}`,
                },
              ]
            : [];
        } else {
          parsed = extractRows(data, rowKeys.split(","));
        }
        setRows(parsed);
        setCached(cacheKey, parsed);
      } catch (e) {
        if (!cached) {
          setRows([]);
          setError(e instanceof Error ? e.message : "Unable to load this list.");
        }
      } finally {
        setLoading(false);
      }
    },
    [cacheKey, token, routePath, rowKeys],
  );

  useEffect(() => {
    setSearch("");
    setEditing(null);
    setSelected(null);
    setActionRow(null);
    setReadOnly(false);
    setCreating(false);
    setError("");
    if (cacheKey) {
      const cached = getCached<Row[]>(cacheKey, 30_000);
      if (cached) setRows(cached.value);
    }
    void load(false);
  }, [visibleTool, cacheKey, load]);

  function openForm(row: Row | "new", viewOnly = false) {
    if (!visibleTool) return;
    setReadOnly(viewOnly);
    const isNew = row === "new";
    const item = isNew ? {} : row;
    const keys = getFieldKeys(visibleTool, isNew, admin);
    const initial = getDefaultFieldValues(visibleTool, item, isNew);
    setFields(Object.fromEntries(keys.map((k) => [k, initial[k] ?? ""])));
    if (visibleTool === "blogs") setFlagOn(!isNew && row.published === true);
    else if (visibleTool === "globalExams") setFlagOn(isNew ? true : row.isFree !== false);
    else if (visibleTool === "plans") setFlagOn(isNew ? true : row.active === true);
    else setFlagOn(false);
    setEditing(row);
  }

  async function save() {
    if (!token || !visibleTool || !editing) return;
    const isNew = editing === "new";
    const id = !isNew ? editing.id : undefined;

    if (
      (visibleTool === "blogs" && (!fields.title?.trim() || !fields.content?.trim())) ||
      (visibleTool === "jobs" &&
        (!fields.title?.trim() || !fields.department?.trim() || !fields.description?.trim())) ||
      (visibleTool === "questions" &&
        (!fields.questionText?.trim() ||
          !Number.isFinite(Number(fields.marks)) ||
          Number(fields.marks) <= 0 ||
          !Number.isFinite(Number(fields.negativeMarks)) ||
          Number(fields.negativeMarks) < 0)) ||
      (visibleTool === "globalExams" &&
        (!fields.title?.trim() ||
          !Number.isFinite(Number(fields.durationMinutes)) ||
          Number(fields.durationMinutes) < 1 ||
          (isNew &&
            (!Number.isFinite(Number(fields.totalQuestions)) ||
              Number(fields.totalQuestions) < 1)))) ||
      (visibleTool === "users" &&
        isNew &&
        (!fields.name?.trim() || !fields.email?.trim() || (fields.password?.length || 0) < 6)) ||
      (visibleTool === "organizations" &&
        (!fields.name?.trim() ||
          !fields.email?.trim() ||
          !fields.district?.trim() ||
          !fields.state?.trim())) ||
      (visibleTool === "seo" && (!fields.route?.trim() || !fields.title?.trim())) ||
      (visibleTool === "plans" && !fields.name?.trim()) ||
      ((visibleTool === "students" || visibleTool === "teachers") &&
        (!fields.name?.trim() || (!fields.email?.trim() && !fields.phone?.trim()))) ||
      (visibleTool === "finance" &&
        (!fields.accountName?.trim() || !fields.accountEmail?.trim() || !fields.contact?.trim()))
    ) {
      setError(isMarathi ? "आवश्यक माहिती योग्य प्रकारे भरा." : "Complete all required fields.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      let path = "";
      let method: "POST" | "PUT" | "PATCH" = "POST";
      let body: Record<string, unknown> = { ...fields };

      if (visibleTool === "blogs") {
        path = "/api/admin/blogs";
        method = "POST";
        body = { ...fields, ...(id ? { id } : {}), published: flagOn };
      } else if (visibleTool === "jobs") {
        path = "/api/admin/jobs";
        method = id ? "PUT" : "POST";
        body = { ...fields, ...(id ? { id } : {}), notifyStudents: false };
      } else if (visibleTool === "questions") {
        path = "/api/coaching/questions/" + encodeURIComponent(String(id));
        method = "PATCH";
      } else if (visibleTool === "globalExams") {
        path = "/api/admin/global-exams";
        method = isNew ? "POST" : "PATCH";
        body = {
          ...(id ? { id } : {}),
          title: fields.title.trim(),
          examType: fields.examType.trim() || "Police Bharti",
          description: fields.description || "",
          durationMinutes: Number(fields.durationMinutes),
          totalQuestions: Number(fields.totalQuestions),
          totalMarks: Number(fields.totalMarks || fields.totalQuestions),
          negativeMarks: Number(fields.negativeMarks || 0),
          passingScore: fields.passingScore?.trim() ? Number(fields.passingScore) : null,
          isFree: flagOn,
          price: flagOn ? 0 : Number(fields.price || 0),
          status: fields.status || "DRAFT",
          sendNotification: false,
        };
      } else if (visibleTool === "users") {
        path = "/api/admin/users";
        method = isNew ? "POST" : "PATCH";
        body = isNew ? fields : { id, role: fields.role, status: fields.status };
      } else if (visibleTool === "organizations") {
        path = "/api/admin/organizations";
        method = "POST";
        const res = await api.workspaceRequest<{
          credentials?: { email: string; password: string };
        }>(token, path, method, body);
        if (res.credentials) {
          Alert.alert(
            "Academy Created",
            `Email: ${res.credentials.email}\nTemp Password: ${res.credentials.password}`,
          );
        }
        invalidateCache("portal:");
        invalidateCache("staff_dash:");
        setEditing(null);
        await load(true);
        setSaving(false);
        return;
      } else if (visibleTool === "plans") {
        path = "/api/admin/plans";
        method = "PATCH";
        body = {
          id,
          name: fields.name.trim(),
          description: fields.description || "",
          price: Number(fields.price || 0),
          maxStudents: Number(fields.maxStudents || 50),
          maxBatches: Number(fields.maxBatches || 5),
          maxExams: Number(fields.maxExams || 10),
          active: flagOn,
        };
      } else if (visibleTool === "seo") {
        path = "/api/admin/seo";
        method = "POST";
      } else if (visibleTool === "students") {
        path = isNew
          ? "/api/coaching/students/add"
          : "/api/coaching/students/" + encodeURIComponent(String(id));
        method = isNew ? "POST" : "PATCH";
      } else if (visibleTool === "teachers") {
        path = "/api/coaching/teachers";
        method = "POST";
      } else if (visibleTool === "finance") {
        path = "/api/coaching/payout-account";
        method = "POST";
      }

      await api.workspaceRequest(token, path, method, body);
      invalidateCache("portal:");
      invalidateCache("staff_dash:");
      if (visibleTool === "globalExams") {
        void refreshExams();
      }
      setEditing(null);
      await load(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  function openDetails(row: Row) {
    setActionRow(null);
    if (caps.canEdit) openForm(row, true);
    else setSelected(row);
  }

  async function toggleContent(row: Row) {
    if (!token || !visibleTool || !caps.canToggle || changing) return;
    if (visibleTool === "users" && row.email === "bhavishm009@gmail.com") {
      setActionRow(null);
      setError("Primary Super Admin account is protected.");
      return;
    }
    const active = !isRowActive(visibleTool, row);
    setActionRow(null);
    setChanging(true);
    setError("");
    try {
      if (visibleTool === "blogs") {
        await api.workspaceRequest(token, "/api/admin/blogs", "POST", {
          ...row,
          published: active,
        });
      } else if (visibleTool === "questions") {
        await api.workspaceRequest(
          token,
          "/api/coaching/questions/" + encodeURIComponent(String(row.id)),
          "PATCH",
          {
            questionText: row.questionText,
            questionTextMr: row.questionTextMr,
            explanation: row.explanation,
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
        void refreshExams();
      } else if (visibleTool === "users") {
        await api.workspaceRequest(token, "/api/admin/users", "PATCH", {
          id: row.id,
          status: active ? "ACTIVE" : "SUSPENDED",
        });
      } else if (visibleTool === "plans") {
        await api.workspaceRequest(token, "/api/admin/plans", "PATCH", {
          id: row.id,
          active,
        });
      } else if (visibleTool === "students") {
        await api.workspaceRequest(
          token,
          "/api/coaching/students/" + encodeURIComponent(String(row.id)),
          "PATCH",
          { academyStatus: active ? "ACTIVE" : "INACTIVE" },
        );
      } else {
        await api.workspaceRequest(token, "/api/admin/jobs", "PUT", {
          ...row,
          status: active ? "ACTIVE" : "INACTIVE",
        });
      }
      invalidateCache("portal:");
      await load(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to change status.");
    } finally {
      setChanging(false);
    }
  }

  function remove(row: Row) {
    if (!token || !visibleTool || !caps.canDelete) return;
    if (visibleTool === "users" && row.email === "bhavishm009@gmail.com") {
      setActionRow(null);
      setError("Primary Super Admin account cannot be deleted.");
      return;
    }
    setActionRow(null);
    Alert.alert(
      isMarathi ? "नोंद हटवायची?" : "Delete this entry?",
      rowTitle(row) +
        (visibleTool === "globalExams"
          ? "\nExams with attempts or purchases are archived."
          : visibleTool === "questions"
            ? "\nThis question will be archived."
            : visibleTool === "students"
              ? "\nRemoves student from this academy."
              : ""),
      [
        { text: isMarathi ? "रद्द करा" : "Cancel", style: "cancel" },
        {
          text:
            visibleTool === "questions"
              ? isMarathi
                ? "संग्रहित करा"
                : "Archive"
              : isMarathi
                ? "हटवा"
                : "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const deleteUrl =
                visibleTool === "questions"
                  ? "/api/coaching/questions/" + encodeURIComponent(String(row.id))
                  : visibleTool === "students"
                    ? "/api/coaching/students/" + encodeURIComponent(String(row.id))
                    : visibleTool === "seo"
                      ? "/api/admin/seo?route=" + encodeURIComponent(String(row.route || row.id))
                      : "/api/admin/" +
                        (visibleTool === "globalExams" ? "global-exams" : visibleTool) +
                        "?id=" +
                        encodeURIComponent(String(row.id));
              await api.workspaceRequest(token, deleteUrl, "DELETE");
              invalidateCache("portal:");
              invalidateCache("staff_dash:");
              if (visibleTool === "globalExams") void refreshExams();
              await load(true);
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
        if (!readOnly && editing !== "new" && caps.canEdit) openForm(editing, true);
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
  if (visibleTool === "broadcast") return <BroadcastScreen />;
  if (visibleTool === "payouts") return <PayoutsScreen />;
  if (creating && caps.useCoachingEditor && visibleTool)
    return (
      <CoachingEditor
        kind={visibleTool as CoachingEditorKind}
        onSaved={() => {
          setCreating(false);
          void load(true);
        }}
      />
    );
  if (!visibleTool) return <StaffDashboardScreen />;

  if (editing) {
    const keys = Object.keys(fields);
    const flagLabel =
      visibleTool === "blogs"
        ? flagOn
          ? "☑ Published"
          : "☐ Publish"
        : visibleTool === "globalExams"
          ? flagOn
            ? "☑ Free Global Exam (₹0)"
            : "☐ Paid Exam (Razorpay Checkout)"
          : visibleTool === "plans"
            ? flagOn
              ? "☑ Plan Active"
              : "☐ Plan Inactive"
            : "";

    return (
      <ScrollView
        key={
          String(editing === "new" ? "new" : editing.id || editing.route) + (readOnly ? "-v" : "-e")
        }
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 28, gap: 10 }}
      >
        <Text style={{ fontSize: 22, fontWeight: "900", color: palette.foreground }}>
          {readOnly
            ? String(fields.title || fields.questionText || fields.name || label(visibleTool))
            : editing === "new"
              ? (isMarathi ? "जोडा" : "Add") + " " + label(visibleTool)
              : (isMarathi ? "संपादित करा" : "Edit") + " " + label(visibleTool)}
        </Text>
        {visibleTool === "users" && editing !== "new" && (
          <Text style={{ color: palette.mutedForeground, fontWeight: "700" }}>
            {`${String(editing.name || "")} (${String(editing.email || "")})`}
          </Text>
        )}
        {keys
          .filter(
            (key) =>
              !(visibleTool === "globalExams" && flagOn && key === "price") &&
              (!readOnly || (fields[key] && key !== "title" && key !== "questionText")),
          )
          .map((key) => {
            const selectOpts = getSelectOptions(visibleTool, key);
            return (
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
                ) : selectOpts ? (
                  <StatusSelect
                    value={fields[key] || ""}
                    options={selectOpts}
                    onChange={(v) => setFields((old) => ({ ...old, [key]: v }))}
                  />
                ) : (
                  <TextInput
                    value={fields[key]}
                    onChangeText={(v) => setFields((old) => ({ ...old, [key]: v }))}
                    keyboardType={
                      NUMERIC_FIELDS.has(key)
                        ? "numeric"
                        : key === "email" || key === "accountEmail"
                          ? "email-address"
                          : "default"
                    }
                    secureTextEntry={key === "password"}
                    editable={!(visibleTool === "seo" && key === "route" && editing !== "new")}
                    multiline={MULTILINE_FIELDS.has(key)}
                    style={{
                      borderWidth: 1,
                      borderColor: palette.border,
                      borderRadius: 12,
                      color: palette.foreground,
                      backgroundColor: palette.surface,
                      padding: 12,
                      minHeight: MULTILINE_FIELDS.has(key) ? 84 : 44,
                    }}
                  />
                )}
              </View>
            );
          })}
        {visibleTool === "questions" &&
          readOnly &&
          editing !== "new" &&
          Array.isArray(editing.options) && (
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
            </ClayCard>
          )}
        {visibleTool === "globalExams" && readOnly && editing !== "new" && !!editing.id && (
          <ExamQuestionsPanel examId={String(editing.id)} />
        )}
        {!!flagLabel && !readOnly && (
          <Pressable
            onPress={() => setFlagOn(!flagOn)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: flagOn }}
            style={{ minHeight: 44, justifyContent: "center" }}
          >
            <Text style={{ color: palette.primary, fontWeight: "800" }}>{flagLabel}</Text>
          </Pressable>
        )}
        {!!error && <Text style={{ color: palette.danger, fontWeight: "700" }}>{error}</Text>}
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
        key={String(selected.id || selected.route || "detail")}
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
            "slug",
            "route",
            "category",
            "department",
            "district",
            "state",
            "subscriptionPlan",
            "examType",
            "difficulty",
            "value",
            "price",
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
                <Text selectable style={{ color: palette.foreground, marginTop: 3 }}>
                  {String(selected[key])}
                </Text>
              </View>
            ) : null,
          )}
        </ClayCard>
        {caps.canEdit && (
          <ClayButton
            title={isMarathi ? "संपादित करा" : "Edit"}
            onPress={() => {
              openForm(selected);
              setSelected(null);
            }}
          />
        )}
        {caps.canDelete && (
          <ClayButton
            title={isMarathi ? "हटवा" : "Delete"}
            color={palette.danger}
            onPress={() => {
              const row = selected;
              setSelected(null);
              remove(row);
            }}
          />
        )}
      </ScrollView>
    );

  const filtered = rows.filter((r) => rowTitle(r).toLowerCase().includes(search.toLowerCase()));
  const canAdd = caps.canAdd;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        key={visibleTool}
        contentContainerStyle={{ padding: 16, paddingBottom: canAdd ? 96 : 24, gap: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load(true)} />}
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
            <ClayButton title="Retry" onPress={() => void load(true)} />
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
              : visibleTool === "plans"
                ? row.active === true
                  ? "Active"
                  : "Inactive"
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
              key={String(row.id || row.route || i)}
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
                          status === "PUBLISHED" ||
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
                            status === "PUBLISHED" ||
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
                  {caps.canEdit && (
                    <Pressable
                      onPress={() => {
                        const row = actionRow;
                        setActionRow(null);
                        openForm(row);
                      }}
                      style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 }}
                    >
                      <Pencil size={20} color={palette.primary} />
                      <Text style={{ color: palette.foreground, fontWeight: "700" }}>
                        {isMarathi ? "संपादित करा" : "Edit"}
                      </Text>
                    </Pressable>
                  )}
                  {caps.canToggle && (
                    <Pressable
                      onPress={() => void toggleContent(actionRow)}
                      style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 }}
                    >
                      {isRowActive(visibleTool, actionRow) ? (
                        <CircleMinus size={20} color={palette.primary} />
                      ) : (
                        <CheckCircle2 size={20} color={palette.primary} />
                      )}
                      <Text style={{ color: palette.foreground, fontWeight: "700" }}>
                        {isRowActive(visibleTool, actionRow)
                          ? isMarathi
                            ? "निष्क्रिय करा"
                            : "Set inactive"
                          : isMarathi
                            ? "सक्रिय करा"
                            : "Set active"}
                      </Text>
                    </Pressable>
                  )}
                  {caps.canDelete && (
                    <Pressable
                      onPress={() => remove(actionRow)}
                      style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 }}
                    >
                      <Trash2 size={20} color={palette.danger} />
                      <Text style={{ color: palette.danger, fontWeight: "700" }}>
                        {visibleTool === "questions"
                          ? isMarathi
                            ? "संग्रहित करा"
                            : "Archive"
                          : isMarathi
                            ? "हटवा"
                            : "Delete"}
                      </Text>
                    </Pressable>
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
            if (caps.useCoachingEditor) setCreating(true);
            else openForm("new");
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
          {value || (isMarathi ? "निवडा" : "Select option")}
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
              {isMarathi ? "पर्याय निवडा" : "Select option"}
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
