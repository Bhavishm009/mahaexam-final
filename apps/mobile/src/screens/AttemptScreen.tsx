import React, { useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeIn, SlideInRight } from "react-native-reanimated";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Cloud,
  Grid,
  Languages,
  Send,
  Timer,
  X,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { ClayButton, ClayCard } from "../components/ClayUI";
import { RADIUS } from "../theme/tokens";

export function AttemptScreen() {
  const {
    palette,
    isMarathi,
    language,
    setLanguage,
    activeAttempt,
    reducedMotion,
    selectAnswer,
    toggleMarkForReview,
    jumpToQuestion,
    submitActiveExam,
    exitAttemptWithoutSubmit,
  } = useApp();

  const [paletteOpen, setPaletteOpen] = useState(false);

  if (!activeAttempt) return null;

  const q = activeAttempt.questions[activeAttempt.currentIndex];
  const mins = Math.floor(activeAttempt.remainingSeconds / 60);
  const secs = activeAttempt.remainingSeconds % 60;
  const timerStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  const urgent = activeAttempt.remainingSeconds < 300;
  const progressRatio =
    (activeAttempt.currentIndex + 1) / Math.max(1, activeAttempt.questions.length);

  const confirmExit = () => {
    Alert.alert(
      isMarathi ? "परीक्षा थांबवायची का?" : "Pause Exam?",
      isMarathi
        ? "तुमची सर्व उत्तरे सर्व्हरवर सेव्ह आहेत. तुम्ही नंतर पुन्हा पुढे सोडवू शकता."
        : "Your saved answers are synced on the server so you can resume anytime.",
      [
        { text: isMarathi ? "चालू ठेवा" : "Continue", style: "cancel" },
        {
          text: isMarathi ? "बाहेर पडा" : "Exit",
          style: "destructive",
          onPress: exitAttemptWithoutSubmit,
        },
      ],
    );
  };

  const confirmSubmit = () => {
    const answeredCount = Object.keys(activeAttempt.answers).length;
    Alert.alert(
      isMarathi ? "परीक्षा सबमिट करायची का?" : "Submit Exam?",
      isMarathi
        ? `तुम्ही ${activeAttempt.questions.length} पैकी ${answeredCount} प्रश्नांची उत्तरे दिली आहेत.`
        : `You answered ${answeredCount} of ${activeAttempt.questions.length} questions. Evaluate score now?`,
      [
        { text: isMarathi ? "रद्द करा" : "Cancel", style: "cancel" },
        {
          text: isMarathi ? "हो, सबमिट करा" : "Yes, Submit",
          onPress: () => submitActiveExam(false),
        },
      ],
    );
  };

  const qStem = q
    ? isMarathi
      ? q.questionTextMr || q.textMr || q.questionText || q.text
      : q.questionText || q.text || q.questionTextMr
    : "";
  const isMarked = q ? activeAttempt.markedForReview.includes(q.id) : false;
  const selectedOptId = q ? activeAttempt.answers[q.id] : undefined;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }}>
      {/* Header */}
      <View
        style={{
          backgroundColor: palette.surface,
          borderBottomWidth: 1.5,
          borderColor: palette.border,
          paddingHorizontal: 12,
          paddingVertical: 10,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Pressable
            onPress={confirmExit}
            style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
            accessibilityLabel="Exit attempt"
          >
            <X size={22} color={palette.foreground} />
          </Pressable>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingHorizontal: 14,
              paddingVertical: 7,
              borderRadius: RADIUS.pill,
              backgroundColor: urgent ? `${palette.danger}22` : palette.primaryContainer,
            }}
          >
            <Timer size={17} color={urgent ? palette.danger : palette.primary} />
            <Text
              style={{
                fontWeight: "900",
                fontSize: 15,
                color: urgent ? palette.danger : palette.onPrimaryContainer,
              }}
            >
              {timerStr}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Pressable
              onPress={() => setLanguage(language === "mr" ? "en" : "mr")}
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
              accessibilityLabel="Switch language"
            >
              <Languages size={20} color={palette.primary} />
            </Pressable>
            <Pressable
              onPress={() => setPaletteOpen(true)}
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
              accessibilityLabel="Open question palette"
            >
              <Grid size={20} color={palette.primary} />
            </Pressable>
          </View>
        </View>

        <View
          style={{
            height: 6,
            backgroundColor: palette.muted,
            borderRadius: 999,
            marginTop: 8,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              width: `${Math.round(progressRatio * 100)}%`,
              height: "100%",
              backgroundColor: palette.primary,
              borderRadius: 999,
            }}
          />
        </View>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 8,
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: "800", color: palette.foreground }}>
            {isMarathi ? "प्रश्न" : "Question"} {activeAttempt.currentIndex + 1} /{" "}
            {activeAttempt.questions.length}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <Cloud size={15} color={activeAttempt.isSyncing ? palette.warning : palette.success} />
            <Text style={{ fontSize: 12, fontWeight: "700", color: palette.mutedForeground }}>
              {activeAttempt.isSyncing
                ? isMarathi
                  ? "सेव्ह होत आहे..."
                  : "Saving..."
                : `${Object.keys(activeAttempt.answers).length} ${isMarathi ? "सोडवले" : "Answered"}`}
            </Text>
          </View>
        </View>
      </View>

      {/* Question & Options */}
      {q ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}>
          <Animated.View
            key={q.id}
            entering={reducedMotion ? undefined : SlideInRight.duration(200)}
            style={{ gap: 12 }}
          >
            <ClayCard>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <View
                  style={{
                    backgroundColor: palette.primaryContainer,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 10,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "800",
                      color: palette.onPrimaryContainer,
                    }}
                  >
                    Q.{activeAttempt.currentIndex + 1} (+{q.marks})
                  </Text>
                </View>

                <Pressable
                  onPress={() => toggleMarkForReview(q.id)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 5,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 10,
                    backgroundColor: isMarked ? `${palette.warning}25` : palette.muted,
                  }}
                >
                  <Bookmark
                    size={15}
                    color={isMarked ? palette.warning : palette.mutedForeground}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: isMarked ? palette.warning : palette.mutedForeground,
                    }}
                  >
                    {isMarathi ? "पुनरावलोकन" : "Review"}
                  </Text>
                </Pressable>
              </View>

              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "800",
                  color: palette.foreground,
                  marginTop: 14,
                  lineHeight: 26,
                }}
              >
                {qStem}
              </Text>
            </ClayCard>

            {q.options.map((opt, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const optLabel = isMarathi
                ? opt.optionTextMr || opt.textMr || opt.optionText || opt.text
                : opt.optionText || opt.text || opt.optionTextMr;
              const selected = selectedOptId === opt.id;

              return (
                <ClayCard
                  key={opt.id}
                  onPress={() => selectAnswer(q.id, opt.id)}
                  backgroundColor={selected ? palette.primaryContainer : palette.surface}
                  borderColor={selected ? palette.primary : palette.border}
                  padding={14}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <View
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 17,
                        backgroundColor: selected ? palette.primary : palette.muted,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {selected ? (
                        <CheckCircle2 size={20} color="#FFFFFF" />
                      ) : (
                        <Text
                          style={{
                            fontWeight: "800",
                            fontSize: 14,
                            color: palette.foreground,
                          }}
                        >
                          {letter}
                        </Text>
                      )}
                    </View>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 15,
                        fontWeight: selected ? "800" : "500",
                        color: palette.foreground,
                        lineHeight: 22,
                      }}
                    >
                      {optLabel}
                    </Text>
                  </View>
                </ClayCard>
              );
            })}
          </Animated.View>
        </ScrollView>
      ) : null}

      {/* Bottom Action Bar */}
      <View
        style={{
          backgroundColor: palette.surface,
          borderTopWidth: 1.5,
          borderColor: palette.border,
          paddingHorizontal: 14,
          paddingVertical: 12,
          flexDirection: "row",
          gap: 10,
          alignItems: "center",
        }}
      >
        <Pressable
          disabled={activeAttempt.currentIndex === 0}
          onPress={() => jumpToQuestion(activeAttempt.currentIndex - 1)}
          style={{
            minHeight: 50,
            paddingHorizontal: 14,
            borderRadius: 16,
            borderWidth: 1.5,
            borderColor: palette.border,
            opacity: activeAttempt.currentIndex === 0 ? 0.45 : 1,
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
          }}
        >
          <ArrowLeft size={18} color={palette.foreground} />
          <Text style={{ fontWeight: "800", color: palette.foreground }}>
            {isMarathi ? "मागील" : "Prev"}
          </Text>
        </Pressable>

        {activeAttempt.currentIndex < activeAttempt.questions.length - 1 ? (
          <ClayButton
            title={isMarathi ? "पुढील प्रश्न" : "Next"}
            icon={<ArrowRight size={18} color="#FFFFFF" />}
            onPress={() => jumpToQuestion(activeAttempt.currentIndex + 1)}
            style={{ flex: 1 }}
          />
        ) : (
          <ClayButton
            title={
              activeAttempt.isSubmitting
                ? isMarathi
                  ? "सबमिट होत आहे..."
                  : "Submitting..."
                : isMarathi
                  ? "परीक्षा सबमिट करा"
                  : "Submit Exam"
            }
            disabled={activeAttempt.isSubmitting}
            icon={<Send size={17} color="#FFFFFF" />}
            color={palette.success}
            onPress={confirmSubmit}
            style={{ flex: 1 }}
          />
        )}

        <ClayButton
          title={isMarathi ? "सबमिट" : "Finish"}
          disabled={activeAttempt.isSubmitting}
          color={palette.secondary}
          onPress={confirmSubmit}
          style={{ paddingHorizontal: 14 }}
        />
      </View>

      {/* Palette Modal */}
      <Modal
        visible={paletteOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPaletteOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              backgroundColor: palette.surface,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              padding: 20,
              maxHeight: "75%",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: "900", color: palette.foreground }}>
                {isMarathi ? "प्रश्न पॅलेट" : "Question Palette"}
              </Text>
              <Pressable onPress={() => setPaletteOpen(false)} style={{ padding: 6 }}>
                <X size={22} color={palette.foreground} />
              </Pressable>
            </View>
            <Text style={{ fontSize: 13, color: palette.mutedForeground, marginTop: 4 }}>
              {Object.keys(activeAttempt.answers).length}/{activeAttempt.questions.length}{" "}
              {isMarathi ? "सोडवले" : "Answered"} • {activeAttempt.markedForReview.length}{" "}
              {isMarathi ? "पुनरावलोकन" : "Marked"}
            </Text>

            <ScrollView contentContainerStyle={{ paddingVertical: 16 }}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                {activeAttempt.questions.map((item, idx) => {
                  const current = idx === activeAttempt.currentIndex;
                  const marked = activeAttempt.markedForReview.includes(item.id);
                  const answered = Boolean(activeAttempt.answers[item.id]);
                  const bg = current
                    ? palette.primary
                    : marked
                      ? palette.warning
                      : answered
                        ? palette.success
                        : palette.muted;
                  const fg = current || marked || answered ? "#FFFFFF" : palette.foreground;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => {
                        jumpToQuestion(idx);
                        setPaletteOpen(false);
                      }}
                      style={{
                        width: 52,
                        height: 48,
                        borderRadius: 13,
                        backgroundColor: bg,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={{ color: fg, fontWeight: "900", fontSize: 15 }}>{idx + 1}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
