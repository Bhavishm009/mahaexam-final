import React, { useCallback, useEffect, useState } from "react";
import { Alert, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { Building2 } from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { api, type AcademySummary } from "../services/api";
import { getCached, setCached } from "../services/cache";
import { ClayButton, ClayCard } from "../components/ClayUI";

export function AcademyScreen() {
  const { palette, isMarathi, token, startExam, startingExamId } = useApp();
  const [mine, setMine] = useState<AcademySummary[]>([]);
  const [directory, setDirectory] = useState<AcademySummary[]>([]);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [joining, setJoining] = useState(false);
  const title = (en: string, mr: string) => (isMarathi ? mr : en);
  const load = useCallback(
    async (force = false) => {
      const dirKey = "academy_dir_v1";
      const mineKey = `academy_mine:${token ? "auth" : "guest"}`;
      const cachedDir = getCached<AcademySummary[]>(dirKey, 30_000);
      const cachedMine = getCached<AcademySummary[]>(mineKey, 30_000);
      if (cachedDir) setDirectory(cachedDir.value);
      if (cachedMine) setMine(cachedMine.value);
      if (cachedDir?.fresh && (!token || cachedMine?.fresh) && !force) return;
      if (!cachedDir) setLoading(true);
      setError("");
      try {
        const results = await Promise.allSettled([
          api.fetchAcademyDirectory(),
          token
            ? api.fetchMyAcademies(token)
            : Promise.resolve({ organizations: [] as AcademySummary[] }),
        ]);
        if (results[0].status === "fulfilled") {
          setDirectory(results[0].value.academies);
          setCached(dirKey, results[0].value.academies);
        }
        if (results[1].status === "fulfilled") {
          setMine(results[1].value.organizations);
          setCached(mineKey, results[1].value.organizations);
        }
        const failed = results.find((r) => r.status === "rejected");
        if (failed?.status === "rejected" && !cachedDir) setError(String(failed.reason));
      } finally {
        setLoading(false);
      }
    },
    [token],
  );
  useEffect(() => {
    void load(false);
  }, [load]);
  function join(value: string, name?: string) {
    if (!token || !value.trim() || joining) return;
    Alert.alert(
      title("Join academy?", "अकॅडेमीमध्ये सामील व्हायचे?"),
      name
        ? name + " · Joining may enroll you in the first active batch."
        : title("Your account will join using this code.", "या कोडने तुमचे खाते जोडले जाईल."),
      [
        { text: title("Cancel", "रद्द करा"), style: "cancel" },
        {
          text: title("Join", "सामील व्हा"),
          onPress: async () => {
            setJoining(true);
            setError("");
            try {
              await api.joinAcademy(token, value);
              setCode("");
              await load(true);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Unable to join.");
            } finally {
              setJoining(false);
            }
          },
        },
      ],
    );
  }
  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 14 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load(true)} />}
    >
      <Text style={{ color: palette.foreground, fontSize: 24, fontWeight: "900" }}>
        {title("My academy", "माझी अकॅडेमी")}
      </Text>
      <ClayCard>
        <Text style={{ color: palette.foreground, fontWeight: "800", fontSize: 17 }}>
          {title("Enrollment", "नोंदणी")}
        </Text>
        {mine.length ? (
          mine.map((a) => (
            <View key={a.id} style={{ marginTop: 10, gap: 8 }}>
              <Text style={{ color: palette.foreground, fontWeight: "800" }}>{a.name}</Text>
              {a.batches?.map((b) => (
                <Text key={b.id} style={{ color: palette.mutedForeground }}>
                  {b.name}
                </Text>
              ))}
              {a.exams?.map((exam) => (
                <ClayButton
                  key={exam.id}
                  title={exam.title}
                  loading={startingExamId === exam.id}
                  onPress={() => void startExam(exam.id)}
                />
              ))}
            </View>
          ))
        ) : (
          <Text style={{ color: palette.mutedForeground, marginTop: 6 }}>
            {error
              ? title("Enrollment could not be confirmed.", "नोंदणी तपासता आली नाही.")
              : title(
                  "No academy selected. You can continue using public exams independently.",
                  "अकॅडेमी निवडलेली नाही. तुम्ही स्वतंत्रपणे सार्वजनिक परीक्षा देऊ शकता.",
                )}
          </Text>
        )}
      </ClayCard>
      {!!error && (
        <ClayCard>
          <Text style={{ color: palette.danger }}>{error}</Text>
          <ClayButton title={title("Retry", "पुन्हा प्रयत्न करा")} onPress={load} />
        </ClayCard>
      )}
      <ClayCard>
        <Text style={{ color: palette.foreground, fontWeight: "800" }}>
          {title("Join with invite code", "आमंत्रण कोड वापरा")}
        </Text>
        <TextInput
          value={code}
          onChangeText={setCode}
          placeholder={title("Invite code", "आमंत्रण कोड")}
          placeholderTextColor={palette.mutedForeground}
          autoCapitalize="characters"
          style={{
            color: palette.foreground,
            borderWidth: 1,
            borderColor: palette.border,
            borderRadius: 12,
            padding: 12,
            marginVertical: 10,
          }}
        />
        <ClayButton
          title={title("Join", "सामील व्हा")}
          disabled={!code.trim()}
          loading={joining}
          onPress={() => join(code)}
        />
      </ClayCard>
      <Text style={{ color: palette.foreground, fontWeight: "900", fontSize: 19 }}>
        {title("Browse academies", "अकॅडेमी पहा")}
      </Text>
      {!loading && !directory.length && !error && (
        <Text style={{ color: palette.mutedForeground }}>
          {title("No academies listed.", "अकॅडेमी उपलब्ध नाहीत.")}
        </Text>
      )}
      {directory.map((a) => (
        <ClayCard key={a.id}>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
            <Building2 color={palette.primary} size={22} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.foreground, fontWeight: "800" }}>{a.name}</Text>
              {!!a.district && <Text style={{ color: palette.mutedForeground }}>{a.district}</Text>}
            </View>
          </View>
          {mine.some((m) => m.id === a.id) ? (
            <Text style={{ color: palette.primary, marginTop: 8 }}>
              {title("Enrolled", "नोंदणी झाली")}
            </Text>
          ) : (
            <View style={{ marginTop: 10 }}>
              <ClayButton
                title={title("Join academy", "अकॅडेमीमध्ये सामील व्हा")}
                onPress={() => join(a.slug, a.name)}
              />
            </View>
          )}
        </ClayCard>
      ))}
    </ScrollView>
  );
}
