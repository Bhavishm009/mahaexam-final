import React from "react";
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { HelpCircle, RefreshCw, Search, X } from "lucide-react-native";
import { PERMISSIONS } from "@mahaexam/shared";
import { useApp } from "../context/AppContext";
import { AnimatedStagger, ClayCard, ShimmerBox } from "../components/ClayUI";
import { ExamRowCard } from "./HomeScreen";

export function ExamsScreen() {
  const {
    palette,
    isMarathi,
    exams,
    categories,
    examsLoading,
    selectedCategory,
    setSelectedCategory,
    examSearchQuery,
    setExamSearchQuery,
    refreshExams,
    startExam,
    attemptStarting,
    startingExamId,
    can,
  } = useApp();

  const canAttempt = can(PERMISSIONS.ATTEMPT_EXAMS);

  const filtered = exams.filter((e) => {
    const catOk = selectedCategory === "all" || e.categorySlug === selectedCategory;
    const q = examSearchQuery.trim().toLowerCase();
    const qOk =
      !q ||
      e.title.toLowerCase().includes(q) ||
      e.examType.toLowerCase().includes(q) ||
      (e.description?.toLowerCase().includes(q) ?? false);
    return catOk && qOk;
  });

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 104, gap: 14 }}
      refreshControl={<RefreshControl refreshing={examsLoading} onRefresh={refreshExams} />}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <View>
          <Text style={{ fontSize: 22, fontWeight: "900", color: palette.foreground }}>
            {isMarathi
              ? `सर्व सराव परीक्षा (${filtered.length})`
              : `All Live Exams (${filtered.length})`}
          </Text>
          <Text style={{ fontSize: 13, color: palette.mutedForeground, marginTop: 2 }}>
            {isMarathi
              ? "१००% अस्सल व निवडक प्रश्नसंच"
              : "100% real verified Maharashtra exam questions"}
          </Text>
        </View>

        <Pressable
          onPress={refreshExams}
          style={{
            width: 44,
            height: 44,
            borderRadius: 14,
            backgroundColor: palette.surface,
            borderWidth: 1.5,
            borderColor: palette.border,
            alignItems: "center",
            justifyContent: "center",
          }}
          accessibilityLabel="Refresh exams"
        >
          <RefreshCw size={18} color={palette.primary} />
        </Pressable>
      </View>

      {/* Search Bar */}
      <View
        style={{
          minHeight: 50,
          borderRadius: 16,
          backgroundColor: palette.surface,
          borderWidth: 1.5,
          borderColor: palette.border,
          paddingHorizontal: 14,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
        }}
      >
        <Search size={18} color={palette.mutedForeground} />
        <TextInput
          value={examSearchQuery}
          onChangeText={setExamSearchQuery}
          placeholder={
            isMarathi
              ? "पोलीस, MPSC, तलाठी, वनरक्षक शोधा..."
              : "Search Police Bharti, MPSC, Talathi..."
          }
          placeholderTextColor={palette.mutedForeground}
          style={{ flex: 1, color: palette.foreground, fontSize: 14, paddingVertical: 12 }}
        />
        {examSearchQuery.length > 0 ? (
          <Pressable onPress={() => setExamSearchQuery("")} style={{ padding: 4 }}>
            <X size={18} color={palette.mutedForeground} />
          </Pressable>
        ) : null}
      </View>

      {/* Category Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        <FilterPill
          label={isMarathi ? `सर्व (${exams.length})` : `All (${exams.length})`}
          selected={selectedCategory === "all"}
          onPress={() => setSelectedCategory("all")}
        />
        {categories.map((cat) => (
          <FilterPill
            key={cat.slug}
            label={`${isMarathi ? cat.nameMr : cat.name} (${cat.examCount})`}
            selected={selectedCategory === cat.slug}
            onPress={() => setSelectedCategory(cat.slug)}
          />
        ))}
      </ScrollView>

      {examsLoading && exams.length === 0 ? (
        <View style={{ gap: 12 }}>
          <ShimmerBox height={125} />
          <ShimmerBox height={125} />
          <ShimmerBox height={125} />
        </View>
      ) : filtered.length === 0 ? (
        <ClayCard>
          <View style={{ alignItems: "center", paddingVertical: 26, gap: 10 }}>
            <HelpCircle size={40} color={palette.mutedForeground} />
            <Text style={{ fontSize: 16, fontWeight: "800", color: palette.foreground }}>
              {isMarathi ? "कोणतीही परीक्षा आढळली नाही" : "No Matching Exams Found"}
            </Text>
          </View>
        </ClayCard>
      ) : (
        filtered.map((exam, idx) => (
          <AnimatedStagger key={exam.id} index={idx}>
            <ExamRowCard
              exam={exam}
              canAttempt={canAttempt}
              starting={attemptStarting && startingExamId === exam.id}
              onStart={() => startExam(exam.id)}
            />
          </AnimatedStagger>
        ))
      )}
    </ScrollView>
  );
}

function FilterPill({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { palette } = useApp();
  return (
    <Pressable
      onPress={onPress}
      style={{
        minHeight: 42,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 14,
        backgroundColor: selected ? palette.primary : palette.surface,
        borderWidth: 1.5,
        borderColor: selected ? palette.primary : palette.border,
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontSize: 13,
          fontWeight: "800",
          color: selected ? "#FFFFFF" : palette.foreground,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
