import React from "react";
import { Modal, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  LogIn,
  RefreshCw,
  XCircle,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import {
  AnimatedLiveBadge,
  AnimatedStagger,
  CircularGauge,
  ClayButton,
  ClayCard,
  ShimmerBox,
} from "../components/ClayUI";
import { RADIUS } from "../theme/tokens";

export function ResultsScreen() {
  const {
    palette,
    isMarathi,
    isLoggedIn,
    openAuthPrompt,
    results,
    analytics,
    resultsLoading,
    selectedResultDetail,
    resultDetailLoading,
    openResultDetail,
    closeResultDetail,
    refreshResults,
  } = useApp();

  if (!isLoggedIn) {
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: 20 }}>
        <ClayCard padding={22}>
          <View style={{ alignItems: "center", gap: 10 }}>
            <ClipboardList size={42} color={palette.primary} />
            <Text
              style={{
                fontSize: 18,
                fontWeight: "800",
                color: palette.foreground,
                textAlign: "center",
              }}
            >
              {isMarathi ? "तुमचे निकाल व विश्लेषण पहा" : "Sign In for Personal Results"}
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: palette.mutedForeground,
                textAlign: "center",
                lineHeight: 19,
              }}
            >
              {isMarathi
                ? "सोडवलेल्या परीक्षांची उत्तरतालिका आणि विषयवार अचूकता पाहण्यासाठी लॉगिन करा."
                : "Sign in to view your evaluated exam scorecards and explanations."}
            </Text>
            <ClayButton
              title={isMarathi ? "लॉगिन / नोंदणी करा" : "Sign In / Create Account"}
              icon={<LogIn size={18} color="#FFFFFF" />}
              color={palette.secondary}
              onPress={() => openAuthPrompt()}
              style={{ marginTop: 6, width: "100%" }}
            />
          </View>
        </ClayCard>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 104, gap: 14 }}
        refreshControl={<RefreshControl refreshing={resultsLoading} onRefresh={refreshResults} />}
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
              {isMarathi ? "निकाल व विश्लेषण" : "Results & Analytics"}
            </Text>
            <Text style={{ fontSize: 13, color: palette.mutedForeground, marginTop: 2 }}>
              {isMarathi
                ? "विषयवार अचूकता आणि सविस्तर उत्तरतालिका"
                : "Subject-wise accuracy and answer key explanations"}
            </Text>
          </View>
          <Pressable
            onPress={refreshResults}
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
          >
            <RefreshCw size={18} color={palette.primary} />
          </Pressable>
        </View>

        {/* Subject Performance Bars */}
        {analytics?.subjects && analytics.subjects.length > 0 ? (
          <ClayCard>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <BarChart3 size={20} color={palette.primary} />
              <Text style={{ fontSize: 16, fontWeight: "800", color: palette.foreground }}>
                {isMarathi ? "विषयवार अचूकता (Subject Accuracy)" : "Subject Accuracy"}
              </Text>
            </View>
            <View style={{ gap: 10 }}>
              {analytics.subjects.slice(0, 6).map((sub, i) => (
                <View key={i} style={{ gap: 4 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 13,
                        fontWeight: "700",
                        color: palette.foreground,
                        flex: 1,
                      }}
                    >
                      {sub.name}
                    </Text>
                    <Text style={{ fontSize: 13, fontWeight: "800", color: palette.primary }}>
                      {Math.round(sub.accuracy)}%
                    </Text>
                  </View>
                  <View
                    style={{
                      height: 8,
                      borderRadius: 999,
                      backgroundColor: palette.muted,
                      overflow: "hidden",
                    }}
                  >
                    <View
                      style={{
                        width: `${Math.min(100, Math.max(4, Math.round(sub.accuracy)))}%`,
                        height: "100%",
                        backgroundColor:
                          sub.accuracy >= 70
                            ? palette.success
                            : sub.accuracy >= 45
                              ? palette.primary
                              : palette.secondary,
                        borderRadius: 999,
                      }}
                    />
                  </View>
                </View>
              ))}
            </View>
          </ClayCard>
        ) : null}

        {/* Results List */}
        {resultsLoading && results.length === 0 ? (
          <View style={{ gap: 12 }}>
            <ShimmerBox height={110} />
            <ShimmerBox height={110} />
          </View>
        ) : results.length === 0 ? (
          <ClayCard>
            <View style={{ alignItems: "center", paddingVertical: 28, gap: 10 }}>
              <ClipboardList size={42} color={palette.mutedForeground} />
              <Text style={{ fontSize: 16, fontWeight: "800", color: palette.foreground }}>
                {isMarathi ? "अद्याप कोणतीही परीक्षा पूर्ण झालेली नाही" : "No Completed Exams Yet"}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: palette.mutedForeground,
                  textAlign: "center",
                  paddingHorizontal: 16,
                }}
              >
                {isMarathi
                  ? "परीक्षा विभागातून एक सराव चाचणी सोडवा आणि त्वरित निकाल व स्पष्टीकरण पहा."
                  : "Attempt any LIVE exam from the Exams tab to view your scorecard and answer explanations."}
              </Text>
            </View>
          </ClayCard>
        ) : (
          results.map((r, idx) => (
            <AnimatedStagger key={r.id} index={idx}>
              <ClayCard onPress={() => openResultDetail(r.resultId || r.attemptId)}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={2}
                      style={{ fontSize: 15, fontWeight: "800", color: palette.foreground }}
                    >
                      {r.exam?.title || "Mock Exam"}
                    </Text>
                    <Text style={{ fontSize: 12, color: palette.mutedForeground, marginTop: 4 }}>
                      {isMarathi ? "बरोबर:" : "Correct:"} {r.correct} •{" "}
                      {isMarathi ? "चूक:" : "Wrong:"} {r.wrong} • {isMarathi ? "गुण:" : "Score:"}{" "}
                      {r.score}/{r.totalMarks}
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 4 }}>
                    <Text style={{ fontSize: 22, fontWeight: "900", color: palette.primary }}>
                      {Math.round(r.percentage)}%
                    </Text>
                    <AnimatedLiveBadge
                      label={r.passed ? (isMarathi ? "उत्तीर्ण" : "PASS") : "PRACTICE"}
                      color={r.passed ? palette.success : palette.secondary}
                    />
                  </View>
                </View>
              </ClayCard>
            </AnimatedStagger>
          ))
        )}
      </ScrollView>

      {/* Result Detail Modal */}
      <Modal
        visible={Boolean(selectedResultDetail) || resultDetailLoading}
        animationType="slide"
        onRequestClose={closeResultDetail}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              padding: 14,
              backgroundColor: palette.surface,
              borderBottomWidth: 1.5,
              borderColor: palette.border,
              gap: 10,
            }}
          >
            <Pressable
              onPress={closeResultDetail}
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
            >
              <ArrowLeft size={22} color={palette.foreground} />
            </Pressable>
            <Text style={{ fontSize: 18, fontWeight: "900", color: palette.foreground, flex: 1 }}>
              {isMarathi ? "सविस्तर निकाल व उत्तरतालिका" : "Detailed Scorecard & Review"}
            </Text>
          </View>

          {resultDetailLoading ? (
            <View style={{ padding: 16, gap: 12 }}>
              <ShimmerBox height={220} />
              <ShimmerBox height={140} />
            </View>
          ) : selectedResultDetail?.result ? (
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 36, gap: 14 }}>
              <ClayCard>
                <View style={{ alignItems: "center", gap: 12 }}>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "800",
                      color: palette.foreground,
                      textAlign: "center",
                    }}
                  >
                    {selectedResultDetail.result.exam.title}
                  </Text>
                  <CircularGauge
                    percentage={selectedResultDetail.result.percentage}
                    scoreText={`${Math.round(selectedResultDetail.result.percentage)}%`}
                    subtitle={`${selectedResultDetail.result.obtainedMarks}/${selectedResultDetail.result.totalMarks}`}
                  />
                  <View style={{ flexDirection: "row", gap: 12, marginTop: 4 }}>
                    <StatChip
                      label={isMarathi ? "बरोबर" : "Correct"}
                      val={`${selectedResultDetail.result.correctCount}`}
                      color={palette.success}
                    />
                    <StatChip
                      label={isMarathi ? "चूक" : "Wrong"}
                      val={`${selectedResultDetail.result.wrongCount}`}
                      color={palette.danger}
                    />
                    <StatChip
                      label={isMarathi ? "सोडलेले" : "Skipped"}
                      val={`${selectedResultDetail.result.unansweredCount}`}
                      color={palette.mutedForeground}
                    />
                  </View>
                </View>
              </ClayCard>

              <Text style={{ fontSize: 17, fontWeight: "900", color: palette.foreground }}>
                {isMarathi ? "प्रश्नांचे स्पष्टीकरण" : "Question-by-Question Review"}
              </Text>

              {selectedResultDetail.questions.map((qItem) => {
                const stem = isMarathi
                  ? qItem.questionTextMr || qItem.questionText
                  : qItem.questionText || qItem.questionTextMr;
                const exp = isMarathi
                  ? qItem.explanationMr || qItem.explanation
                  : qItem.explanation;

                return (
                  <ClayCard key={qItem.id}>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "800", color: palette.primary }}>
                        Q.{qItem.order} • {qItem.subjectName}
                      </Text>
                      {qItem.isCorrect ? (
                        <CheckCircle2 size={18} color={palette.success} />
                      ) : (
                        <XCircle size={18} color={palette.danger} />
                      )}
                    </View>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "800",
                        color: palette.foreground,
                        marginTop: 8,
                        lineHeight: 22,
                      }}
                    >
                      {stem}
                    </Text>

                    <View style={{ marginTop: 10, gap: 6 }}>
                      {qItem.options.map((opt) => {
                        const chosen = qItem.selectedOptionId === opt.id;
                        const correct = opt.isCorrect === true;
                        const optLabel = isMarathi
                          ? opt.optionTextMr || opt.textMr || opt.optionText || opt.text
                          : opt.optionText || opt.text || opt.optionTextMr;
                        const bg = correct
                          ? `${palette.success}22`
                          : chosen
                            ? `${palette.danger}22`
                            : palette.muted;
                        const border = correct
                          ? palette.success
                          : chosen
                            ? palette.danger
                            : "transparent";

                        return (
                          <View
                            key={opt.id}
                            style={{
                              padding: 10,
                              borderRadius: 12,
                              backgroundColor: bg,
                              borderWidth: 1.2,
                              borderColor: border,
                              flexDirection: "row",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <Text
                              style={{
                                flex: 1,
                                fontSize: 13,
                                color: palette.foreground,
                                fontWeight: correct || chosen ? "800" : "500",
                              }}
                            >
                              {optLabel}
                            </Text>
                            {correct ? (
                              <Text
                                style={{ fontSize: 11, fontWeight: "800", color: palette.success }}
                              >
                                ✓
                              </Text>
                            ) : chosen ? (
                              <Text
                                style={{ fontSize: 11, fontWeight: "800", color: palette.danger }}
                              >
                                ✕
                              </Text>
                            ) : null}
                          </View>
                        );
                      })}
                    </View>

                    {exp ? (
                      <View
                        style={{
                          marginTop: 10,
                          backgroundColor: palette.primaryContainer,
                          padding: 10,
                          borderRadius: 12,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            color: palette.onPrimaryContainer,
                            lineHeight: 18,
                            fontWeight: "600",
                          }}
                        >
                          {exp}
                        </Text>
                      </View>
                    ) : null}
                  </ClayCard>
                );
              })}
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function StatChip({ label, val, color }: { label: string; val: string; color: string }) {
  return (
    <View
      style={{
        backgroundColor: `${color}1A`,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: RADIUS.md,
        alignItems: "center",
      }}
    >
      <Text style={{ fontSize: 17, fontWeight: "900", color }}>{val}</Text>
      <Text style={{ fontSize: 11, fontWeight: "700", color }}>{label}</Text>
    </View>
  );
}
