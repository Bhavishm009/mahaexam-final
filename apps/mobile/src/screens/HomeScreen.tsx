import React from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  FileText,
  Layers,
  Play,
  Shield,
  Sparkles,
  Trees,
} from "lucide-react-native";
import { PERMISSIONS, type ExamItemDto } from "@mahaexam/shared";
import { useApp } from "../context/AppContext";
import {
  AnimatedLiveBadge,
  AnimatedStagger,
  ClayButton,
  ClayCard,
  ShimmerBox,
} from "../components/ClayUI";
import { RADIUS } from "../theme/tokens";

export function CategoryIcon({
  slug,
  color,
  size = 20,
}: {
  slug: string;
  color: string;
  size?: number;
}) {
  switch (slug) {
    case "police-bharti":
      return <Shield size={size} color={color} />;
    case "mpsc":
      return <Award size={size} color={color} />;
    case "talathi":
      return <FileText size={size} color={color} />;
    case "zp-bharti":
      return <Building2 size={size} color={color} />;
    case "vanrakshak":
      return <Trees size={size} color={color} />;
    case "pyq":
      return <BookOpen size={size} color={color} />;
    default:
      return <Layers size={size} color={color} />;
  }
}

export function HomeScreen() {
  const {
    palette,
    isMarathi,
    user,
    exams,
    categories,
    results,
    jobs,
    examsLoading,
    attemptStarting,
    startingExamId,
    installedVersion,
    updateManifest,
    downloadProgress,
    updateError,
    installAppUpdate,
    can,
    refreshExams,
    startExam,
    setSelectedCategory,
    setActiveTab,
  } = useApp();

  const firstName = user?.name?.split(" ")[0] || (isMarathi ? "विद्यार्थी मित्र" : "Aspirant");
  const avgScore = results.length
    ? Math.round(results.reduce((s, r) => s + (r.percentage || 0), 0) / results.length)
    : 0;
  const canAttempt = can(PERMISSIONS.ATTEMPT_EXAMS);

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 16 }}
      refreshControl={<RefreshControl refreshing={examsLoading} onRefresh={refreshExams} />}
    >
      {/* Auto-Update Notification Banner on Main Screen */}
      {updateManifest?.updateAvailable ? (
        <ClayCard backgroundColor={`${palette.secondary}18`} borderColor={`${palette.secondary}88`}>
          <View style={{ gap: 10 }}>
            <Pressable
              onPress={() => setActiveTab("updates")}
              style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
            >
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: `${palette.secondary}26`,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Sparkles size={22} color={palette.secondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "900", fontSize: 15, color: palette.secondary }}>
                  {isMarathi
                    ? `नवीन Android अपडेट उपलब्ध! (v${updateManifest.latestVersionName})`
                    : `New Android Update Available! (v${updateManifest.latestVersionName})`}
                </Text>
                <Text style={{ fontSize: 12, color: palette.mutedForeground, marginTop: 2 }}>
                  {`v${installedVersion.versionName} → v${updateManifest.latestVersionName}${
                    updateManifest.forceUpdate
                      ? isMarathi
                        ? " · आवश्यक अपडेट"
                        : " · Required"
                      : ""
                  }`}
                </Text>
              </View>
              <ArrowRight size={18} color={palette.secondary} />
            </Pressable>

            <Text style={{ fontSize: 13, color: palette.foreground, lineHeight: 19 }}>
              {isMarathi
                ? updateManifest.releaseNotesMr ||
                  updateManifest.releaseNotes ||
                  "नवीन फीचर्स आणि सुधारणांसह नवीनतम आवृत्ती आता उपलब्ध आहे."
                : updateManifest.releaseNotes ||
                  "A newer Android release is ready with improvements."}
            </Text>

            {!!updateError && (
              <Text style={{ fontSize: 12, color: palette.danger, fontWeight: "700" }}>
                {updateError}
              </Text>
            )}

            {downloadProgress !== null ? (
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 12, fontWeight: "800", color: palette.secondary }}>
                  {isMarathi
                    ? `अपडेट डाउनलोड होत आहे: ${downloadProgress}%`
                    : `Downloading update: ${downloadProgress}%`}
                </Text>
                <View
                  style={{
                    height: 8,
                    borderRadius: 6,
                    backgroundColor: palette.border,
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      width: `${Math.min(100, Math.max(4, downloadProgress))}%`,
                      height: "100%",
                      backgroundColor: palette.secondary,
                    }}
                  />
                </View>
              </View>
            ) : (
              <ClayButton
                title={
                  isMarathi
                    ? `आता अपडेट करा (v${updateManifest.latestVersionName})`
                    : `Update Now (v${updateManifest.latestVersionName})`
                }
                color={palette.secondary}
                onPress={() => void installAppUpdate()}
              />
            )}
          </View>
        </ClayCard>
      ) : null}

      {/* Hero Gradient Banner */}
      <AnimatedStagger index={0}>
        <LinearGradient
          colors={["#1E3A8A", "#172554"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: RADIUS.xl,
            padding: 20,
            shadowColor: "#1E3A8A",
            shadowOpacity: 0.16,
            shadowRadius: 8,
            elevation: 4,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <AnimatedLiveBadge label={`${exams.length} LIVE EXAMS`} color="#34D399" />
          </View>

          <Text style={{ fontSize: 23, fontWeight: "800", color: "#FFFFFF", marginTop: 14 }}>
            {isMarathi ? `नमस्कार ${firstName},` : `Welcome, ${firstName}`}
          </Text>
          <Text style={{ fontSize: 14, color: "#DBEAFE", marginTop: 4, lineHeight: 20 }}>
            {isMarathi
              ? "पोलीस भरती, MPSC, तलाठी, वनरक्षक आणि जिल्हा परिषद परीक्षांसाठी अस्सल प्रश्नसंच सोडवा."
              : "Attempt verified real-question CBT tests across Police Bharti, MPSC, Talathi & ZP."}
          </Text>

          <ClayButton
            title={isMarathi ? "सराव परीक्षा सुरू करा" : `Explore ${exams.length} Live Exams`}
            icon={<Play size={18} color="#FFFFFF" />}
            color="#EA580C"
            onPress={() => setActiveTab("exams")}
            style={{ marginTop: 16 }}
          />
        </LinearGradient>
      </AnimatedStagger>

      {user?.role === "STUDENT" && (
        <ClayCard onPress={() => setActiveTab("academy")}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 }}>
            <Building2 size={23} color={palette.primary} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.foreground, fontWeight: "800", fontSize: 16 }}>
                {isMarathi ? "माझी अकॅडेमी" : "My academy"}
              </Text>
              <Text style={{ color: palette.mutedForeground, fontSize: 13 }}>
                {isMarathi
                  ? "स्वतंत्र अभ्यास किंवा अकॅडेमी निवडा"
                  : "Study independently or manage academy enrollment"}
              </Text>
            </View>
            <ArrowRight size={19} color={palette.primary} />
          </View>
        </ClayCard>
      )}

      {/* Metrics Trio */}
      <AnimatedStagger index={1}>
        <View style={{ flexDirection: "row", gap: 10 }}>
          {[
            {
              value: `${exams.length}`,
              label: isMarathi ? "लाइव्ह परीक्षा" : "Live Tests",
              color: palette.primary,
            },
            {
              value: `${results.length}`,
              label: isMarathi ? "पूर्ण चाचण्या" : "Attempted",
              color: palette.secondary,
            },
            {
              value: `${avgScore}%`,
              label: isMarathi ? "सरासरी गुण" : "Avg Score",
              color: palette.success,
            },
          ].map((stat, idx) => (
            <ClayCard key={idx} style={{ flex: 1 }} padding={12}>
              <Text style={{ fontSize: 22, fontWeight: "900", color: stat.color }}>
                {stat.value}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: palette.mutedForeground,
                  marginTop: 2,
                }}
              >
                {stat.label}
              </Text>
            </ClayCard>
          ))}
        </View>
      </AnimatedStagger>

      {/* Categories Strip */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: "900", color: palette.foreground }}>
          {isMarathi ? "परीक्षा विभाग (Categories)" : "Exam Categories"}
        </Text>
        <Text style={{ fontSize: 13, fontWeight: "700", color: palette.primary }}>
          {categories.length} {isMarathi ? "विभाग" : "Portals"}
        </Text>
      </View>

      {examsLoading && categories.length === 0 ? (
        <ShimmerBox height={110} />
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12 }}
        >
          {categories.map((cat) => (
            <ClayCard
              key={cat.slug}
              onPress={() => {
                setSelectedCategory(cat.slug);
                setActiveTab("exams");
              }}
              style={{ width: 152 }}
              padding={14}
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
                <CategoryIcon slug={cat.slug} color={palette.primary} size={22} />
              </View>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 14,
                  fontWeight: "800",
                  color: palette.foreground,
                  marginTop: 10,
                }}
              >
                {isMarathi ? cat.nameMr : cat.name}
              </Text>
              <Text style={{ fontSize: 12, color: palette.mutedForeground, marginTop: 2 }}>
                {cat.examCount} {isMarathi ? "परीक्षा" : "Exams"}
              </Text>
            </ClayCard>
          ))}
        </ScrollView>
      )}

      {/* Featured Exams */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: "900", color: palette.foreground }}>
          {isMarathi ? "नवीनतम लाइव्ह परीक्षा" : "Featured Live Exams"}
        </Text>
        <Pressable
          onPress={() => setActiveTab("exams")}
          style={{
            backgroundColor: palette.primaryContainer,
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 12,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "800", color: palette.onPrimaryContainer }}>
            {isMarathi ? "सर्व पहा" : "View All"}
          </Text>
        </Pressable>
      </View>

      {examsLoading && exams.length === 0 ? (
        <View style={{ gap: 12 }}>
          <ShimmerBox height={120} />
          <ShimmerBox height={120} />
        </View>
      ) : (
        exams.slice(0, 5).map((exam, idx) => (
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

      {/* Govt Jobs Banner */}
      {jobs.length > 0 ? (
        <ClayCard onPress={() => setActiveTab("jobs")}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 14,
                backgroundColor: palette.secondaryContainer,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Briefcase size={22} color={palette.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: "800", color: palette.foreground }}>
                {isMarathi
                  ? `ताज्या भरती जाहिराती (${jobs.length})`
                  : `Latest Govt Job Alerts (${jobs.length})`}
              </Text>
              <Text
                numberOfLines={1}
                style={{ fontSize: 13, color: palette.mutedForeground, marginTop: 2 }}
              >
                {isMarathi ? jobs[0].titleMr || jobs[0].title : jobs[0].title}
              </Text>
            </View>
            <ArrowRight size={20} color={palette.foreground} />
          </View>
        </ClayCard>
      ) : null}
    </ScrollView>
  );
}

export function ExamRowCard({
  exam,
  canAttempt,
  starting,
  onStart,
}: {
  exam: ExamItemDto;
  canAttempt: boolean;
  starting: boolean;
  onStart: () => void;
}) {
  const { palette, isMarathi, isLoggedIn, openAuthPrompt } = useApp();

  return (
    <ClayCard
      onPress={
        !starting && (canAttempt || !isLoggedIn)
          ? () => (isLoggedIn ? onStart() : openAuthPrompt(exam.id))
          : undefined
      }
    >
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
            borderRadius: RADIUS.pill,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "800", color: palette.onPrimaryContainer }}>
            {isMarathi ? exam.categoryNameMr || exam.examType : exam.categoryName || exam.examType}
          </Text>
        </View>
        <AnimatedLiveBadge
          label={
            exam.isFree
              ? "FREE"
              : exam.isPurchased
                ? isMarathi
                  ? "अनलॉक्ड"
                  : "UNLOCKED"
                : `₹${exam.price}`
          }
          color={exam.isFree || exam.isPurchased ? palette.success : palette.secondary}
        />
      </View>

      <Text
        numberOfLines={2}
        style={{ fontSize: 16, fontWeight: "800", color: palette.foreground, marginTop: 10 }}
      >
        {exam.title}
      </Text>
      {exam.description ? (
        <Text
          numberOfLines={2}
          style={{ fontSize: 13, color: palette.mutedForeground, marginTop: 4, lineHeight: 18 }}
        >
          {exam.description}
        </Text>
      ) : null}

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          marginTop: 14,
        }}
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Pill text={`${exam.totalQuestions} Qs`} />
          <Pill text={`${exam.durationMinutes} min`} />
          {exam.negativeMarks > 0 ? <Pill text={`-${exam.negativeMarks}`} /> : null}
        </View>

        <Pressable
          disabled={(!canAttempt && isLoggedIn) || starting}
          onPress={() => (isLoggedIn ? onStart() : openAuthPrompt(exam.id))}
          style={{
            backgroundColor:
              !exam.isFree && exam.price > 0 && !exam.isPurchased
                ? palette.secondary
                : canAttempt || !isLoggedIn
                  ? palette.primary
                  : palette.muted,
            minHeight: 44,
            paddingHorizontal: 14,
            paddingVertical: 9,
            borderRadius: 13,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          {starting ? <ActivityIndicator size="small" color="#FFFFFF" /> : null}
          <Text
            style={{
              color: canAttempt || !isLoggedIn ? "#FFFFFF" : palette.mutedForeground,
              fontWeight: "800",
              fontSize: 13,
            }}
          >
            {starting
              ? isMarathi
                ? "सुरू..."
                : "Loading..."
              : !isLoggedIn
                ? !exam.isFree && exam.price > 0
                  ? isMarathi
                    ? `लॉगिन • ₹${exam.price}`
                    : `Sign in • ₹${exam.price}`
                  : isMarathi
                    ? "लॉगिन करून सोडवा"
                    : "Sign in to attempt"
                : !exam.isFree && exam.price > 0 && !exam.isPurchased
                  ? isMarathi
                    ? `₹${exam.price} अनलॉक`
                    : `Unlock ₹${exam.price}`
                  : isMarathi
                    ? "सोडवा"
                    : "Attempt"}
          </Text>
          {!starting ? (
            <ArrowRight
              size={15}
              color={canAttempt || !isLoggedIn ? "#FFFFFF" : palette.mutedForeground}
            />
          ) : null}
        </Pressable>
      </View>
    </ClayCard>
  );
}

function Pill({ text }: { text: string }) {
  const { palette } = useApp();
  return (
    <View
      style={{
        backgroundColor: palette.muted,
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 9,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "700", color: palette.mutedForeground }}>
        {text}
      </Text>
    </View>
  );
}
