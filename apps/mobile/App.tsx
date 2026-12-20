import React, { useEffect, useRef, useState } from "react";
import { BackHandler, Pressable, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  ClipboardList,
  Fingerprint,
  Home,
  Menu,
  User,
} from "lucide-react-native";
import { AppProvider, useApp } from "./src/context/AppContext";
import { AppDrawer, type DrawerDestination } from "./src/components/AppDrawer";
import { UpdatesScreen } from "./src/screens/UpdatesScreen";
import { AppHeader, BrandMark } from "./src/components/AppHeader";
import { RazorpayModal } from "./src/components/RazorpayModal";
import { AnimatedTabBar, ClayButton, ClayCard, type TabDef } from "./src/components/ClayUI";
import { AuthScreen, SplashScreen } from "./src/screens/AuthScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { ExamsScreen } from "./src/screens/ExamsScreen";
import { AttemptScreen } from "./src/screens/AttemptScreen";
import { ResultsScreen } from "./src/screens/ResultsScreen";
import { JobsAndBlogsScreen, NotificationsScreen } from "./src/screens/JobsAndAlertsScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";
import { AcademyScreen } from "./src/screens/AcademyScreen";
import { StudentInsightsScreen } from "./src/screens/StudentInsightsScreen";
import { toolLabels, toolsForRole, type ToolKey } from "./src/services/workspace-tools";
import { PortalScreen, type PortalHandle } from "./src/screens/PortalScreen";

function MainShell() {
  const {
    booting,
    authModalOpen,
    closeAuthPrompt,
    activeAttempt,
    activePaymentOrder,
    paymentVerifying,
    closePaymentModal,
    confirmPaymentSuccess,
    activeTab,
    setActiveTab,
    unreadCount,
    user,
    palette,
    isMarathi,
    biometricLockPending,
    biometricBusy,
    unlockAppWithBiometric,
    logout,
  } = useApp();

  const portalRef = useRef<PortalHandle>(null);
  const [workspaceTool, setWorkspaceTool] = useState<ToolKey | null>(null);
  const staff = toolsForRole(user?.role).length > 0;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [contentSection, setContentSection] = useState<"jobs" | "blogs">("jobs");

  function navigateFromDrawer(destination: DrawerDestination, tool?: ToolKey) {
    setDrawerOpen(false);
    if (destination === "workspace") {
      setWorkspaceTool(null);
      setActiveTab("home");
    } else if (destination === "portal") {
      setWorkspaceTool(tool || null);
      setActiveTab("portal");
    } else if (destination === "jobs" || destination === "blogs") {
      setContentSection(destination);
      setActiveTab("jobs");
    } else {
      setActiveTab(destination);
    }
  }

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      if (authModalOpen) {
        closeAuthPrompt();
        return true;
      }
      if (activeAttempt) return false;
      if (activeTab === "portal" && portalRef.current?.goBack()) return true;
      if (activeTab !== "home") {
        setActiveTab("home");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [drawerOpen, authModalOpen, closeAuthPrompt, activeAttempt, activeTab, setActiveTab]);

  if (booting) {
    return (
      <>
        <StatusBar style="light" />
        <SplashScreen />
      </>
    );
  }

  if (biometricLockPending && user) {
    return (
      <SafeAreaView
        edges={["top", "bottom"]}
        style={{
          flex: 1,
          backgroundColor: palette.background,
          justifyContent: "center",
          padding: 24,
        }}
      >
        <StatusBar style={palette.isDark ? "light" : "dark"} />
        <ClayCard padding={24}>
          <View style={{ alignItems: "center", gap: 14 }}>
            <View
              style={{
                width: 68,
                height: 68,
                borderRadius: 20,
                backgroundColor: `${palette.primary}15`,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Fingerprint size={34} color={palette.primary} />
            </View>
            <Text
              style={{
                fontSize: 20,
                fontWeight: "800",
                color: palette.foreground,
                textAlign: "center",
              }}
            >
              {isMarathi ? "MahaExam लॉक केलेले आहे" : "MahaExam Locked"}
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
                ? `${user.name} खात्यात प्रवेश करण्यासाठी तुमचे फिंगरप्रिंट / फेस लॉक वापरा.`
                : `Verify biometric unlock to continue as ${user.name}.`}
            </Text>
            <ClayButton
              title={isMarathi ? "बायोमेट्रिकने उघडा" : "Unlock with Biometric"}
              icon={<Fingerprint size={18} color="#FFFFFF" />}
              color={palette.primary}
              loading={biometricBusy}
              onPress={() => void unlockAppWithBiometric()}
              style={{ width: "100%", marginTop: 6 }}
            />
            <Pressable onPress={() => void logout()} style={{ padding: 10 }}>
              <Text style={{ color: palette.danger, fontWeight: "700", fontSize: 13 }}>
                {isMarathi ? "लॉगआउट करा" : "Sign Out"}
              </Text>
            </Pressable>
          </View>
        </ClayCard>
      </SafeAreaView>
    );
  }

  if (activeAttempt) {
    return (
      <>
        <StatusBar style={palette.isDark ? "light" : "dark"} />
        <AttemptScreen />
      </>
    );
  }

  const tabs: TabDef[] = [
    {
      key: "home",
      labelEn: "Home",
      labelMr: "मुख्यपृष्ठ",
      icon: (c, s) => <Home color={c} size={s} />,
    },
    {
      key: "exams",
      labelEn: "Exams",
      labelMr: "परीक्षा",
      icon: (c, s) => <BookOpen color={c} size={s} />,
    },
    {
      key: "results",
      labelEn: "Results",
      labelMr: "निकाल",
      icon: (c, s) => <ClipboardList color={c} size={s} />,
    },
    {
      key: "profile",
      labelEn: "Profile",
      labelMr: "प्रोफाइल",
      icon: (c, s) => <User color={c} size={s} />,
    },
  ];

  if (authModalOpen) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.background }}>
        <StatusBar style={palette.isDark ? "light" : "dark"} />
        <AuthScreen onClose={closeAuthPrompt} />
        {!staff && (
          <SafeAreaView edges={["bottom"]} style={{ backgroundColor: palette.background }}>
            <AnimatedTabBar
              tabs={tabs}
              activeTab={
                activeTab === "jobs" ||
                activeTab === "notifications" ||
                activeTab === "admin" ||
                activeTab === "updates" ||
                activeTab === "portal" ||
                activeTab === "settings" ||
                activeTab === "academy" ||
                activeTab === "insights" ||
                activeTab === "payments"
                  ? "home"
                  : activeTab
              }
              onSelect={(tab) => {
                closeAuthPrompt();
                setActiveTab(tab);
              }}
            />
          </SafeAreaView>
        )}
      </View>
    );
  }

  const isSubView =
    (staff && activeTab === "profile") ||
    activeTab === "jobs" ||
    activeTab === "notifications" ||
    activeTab === "admin" ||
    activeTab === "updates" ||
    activeTab === "portal" ||
    activeTab === "settings" ||
    activeTab === "academy" ||
    activeTab === "insights" ||
    activeTab === "payments";
  const subTitle =
    staff && activeTab === "profile"
      ? isMarathi
        ? "प्रोफाइल"
        : "Profile"
      : activeTab === "insights"
        ? isMarathi
          ? "प्रगती व रँक"
          : "Progress & ranks"
        : activeTab === "payments"
          ? isMarathi
            ? "माझे पेमेंट्स"
            : "My payments"
          : activeTab === "settings"
            ? isMarathi
              ? "सेटिंग्ज"
              : "Settings"
            : activeTab === "academy"
              ? isMarathi
                ? "माझी अकॅडेमी"
                : "My academy"
              : activeTab === "portal" && workspaceTool
                ? toolLabels[workspaceTool][isMarathi ? 1 : 0]
                : activeTab === "updates"
                  ? isMarathi
                    ? "अ‍ॅप अपडेट्स"
                    : "App updates"
                  : activeTab === "jobs"
                    ? isMarathi
                      ? "भरती जाहिराती व लेख"
                      : "Job Alerts & Guides"
                    : activeTab === "notifications"
                      ? isMarathi
                        ? "सूचना (Notifications)"
                        : "Notifications"
                      : activeTab === "portal"
                        ? isMarathi
                          ? "पोर्टल पर्याय"
                          : "Portal tools"
                        : isMarathi
                          ? "अ‍ॅडमिन कन्सोल"
                          : "Admin Console";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
      <StatusBar style={palette.isDark ? "light" : "dark"} />

      <View style={{ flex: 1 }}>
        <AppHeader>
          {isSubView ? (
            <Pressable
              onPress={() => {
                if (activeTab === "portal" && portalRef.current?.goBack()) return;
                setActiveTab("home");
              }}
              accessibilityLabel={isMarathi ? "मागे" : "Back"}
              style={{
                minHeight: 44,
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                paddingRight: 12,
              }}
            >
              <ArrowLeft size={21} color={palette.foreground} />
              <Text
                numberOfLines={1}
                style={{
                  flexShrink: 1,
                  fontSize: 17,
                  fontWeight: "800",
                  color: palette.foreground,
                }}
              >
                {subTitle}
              </Text>
            </Pressable>
          ) : (
            <BrandMark />
          )}

          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Pressable
              onPress={() => setDrawerOpen((open) => !open)}
              accessibilityLabel={drawerOpen ? "Close menu" : "Open menu"}
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
            >
              <Menu size={22} color={palette.foreground} />
            </Pressable>

            <Pressable
              onPress={() => setActiveTab(activeTab === "notifications" ? "home" : "notifications")}
              accessibilityLabel="Notifications"
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor:
                  activeTab === "notifications" ? palette.primaryContainer : "transparent",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              <Bell
                size={20}
                color={activeTab === "notifications" ? palette.primary : palette.mutedForeground}
              />
              {unreadCount > 0 ? (
                <View
                  style={{
                    position: "absolute",
                    top: 7,
                    right: 7,
                    minWidth: 16,
                    height: 16,
                    borderRadius: 8,
                    backgroundColor: palette.secondary,
                    alignItems: "center",
                    justifyContent: "center",
                    paddingHorizontal: 3,
                  }}
                >
                  <Text style={{ color: "#FFFFFF", fontSize: 10, fontWeight: "800" }}>
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        </AppHeader>

        <View style={{ flex: 1 }}>
          {activeTab === "home" &&
            (staff ? (
              <PortalScreen tool={null} onMenu={() => setDrawerOpen(true)} />
            ) : (
              <HomeScreen />
            ))}
          {activeTab === "exams" && <ExamsScreen />}
          {activeTab === "results" && <ResultsScreen />}
          {activeTab === "jobs" && (
            <JobsAndBlogsScreen key={contentSection} initialSegment={contentSection} />
          )}
          {activeTab === "notifications" && <NotificationsScreen />}
          {activeTab === "profile" && <ProfileScreen />}
          {activeTab === "admin" && <PortalScreen tool={null} onMenu={() => setDrawerOpen(true)} />}
          {activeTab === "settings" && <SettingsScreen />}
          {activeTab === "academy" && <AcademyScreen />}
          {(activeTab === "insights" || activeTab === "payments") && (
            <StudentInsightsScreen mode={activeTab} />
          )}
          {activeTab === "updates" && <UpdatesScreen />}
          {activeTab === "portal" && (
            <PortalScreen ref={portalRef} tool={workspaceTool} onMenu={() => setDrawerOpen(true)} />
          )}
        </View>
        <AppDrawer
          visible={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          onNavigate={navigateFromDrawer}
        />
        <RazorpayModal
          order={activePaymentOrder}
          verifying={paymentVerifying}
          onSuccess={confirmPaymentSuccess}
          onClose={closePaymentModal}
        />
      </View>

      {staff ? (
        <SafeAreaView edges={["bottom"]} style={{ backgroundColor: palette.background }} />
      ) : (
        <SafeAreaView edges={["bottom"]} style={{ backgroundColor: palette.background }}>
          <AnimatedTabBar
            tabs={tabs}
            activeTab={tabs.some((tab) => tab.key === activeTab) ? activeTab : "home"}
            onSelect={setActiveTab}
          />
        </SafeAreaView>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <MainShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}
