import React, { useEffect, useState } from "react";
import { BackHandler, Pressable, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Bell, BookOpen, ClipboardList, Home, Menu, User } from "lucide-react-native";
import { AppProvider, useApp } from "./src/context/AppContext";
import { AppDrawer, type DrawerDestination } from "./src/components/AppDrawer";
import { UpdatesScreen } from "./src/screens/UpdatesScreen";
import { AppHeader, BrandMark } from "./src/components/AppHeader";
import { AnimatedTabBar, type TabDef } from "./src/components/ClayUI";
import { AuthScreen, SplashScreen } from "./src/screens/AuthScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { ExamsScreen } from "./src/screens/ExamsScreen";
import { AttemptScreen } from "./src/screens/AttemptScreen";
import { ResultsScreen } from "./src/screens/ResultsScreen";
import { JobsAndBlogsScreen, NotificationsScreen } from "./src/screens/JobsAndAlertsScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { AdminScreen } from "./src/screens/AdminScreen";
import { PortalScreen } from "./src/screens/PortalScreen";

function MainShell() {
  const {
    booting,
    authModalOpen,
    closeAuthPrompt,
    activeAttempt,
    activeTab,
    setActiveTab,
    unreadCount,
    user,
    palette,
    isMarathi,
  } = useApp();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [contentSection, setContentSection] = useState<"jobs" | "blogs">("jobs");

  function navigateFromDrawer(destination: DrawerDestination) {
    setDrawerOpen(false);
    if (destination === "jobs" || destination === "blogs") {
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

  if (activeAttempt) {
    return (
      <>
        <StatusBar style={palette.isDark ? "light" : "dark"} />
        <AttemptScreen />
      </>
    );
  }

  // Clean 4-tab primary bottom bar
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
        <SafeAreaView edges={["bottom"]} style={{ backgroundColor: palette.background }}>
          <AnimatedTabBar
            tabs={tabs}
            activeTab={
              activeTab === "jobs" ||
              activeTab === "notifications" ||
              activeTab === "admin" ||
              activeTab === "updates" ||
              activeTab === "portal"
                ? "home"
                : activeTab
            }
            onSelect={(tab) => {
              closeAuthPrompt();
              setActiveTab(tab);
            }}
          />
        </SafeAreaView>
      </View>
    );
  }

  const isSubView =
    activeTab === "jobs" ||
    activeTab === "notifications" ||
    activeTab === "admin" ||
    activeTab === "updates" ||
    activeTab === "portal";
  const subTitle =
    activeTab === "updates"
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

      <AppHeader>
        {isSubView ? (
          <Pressable
            onPress={() => setActiveTab("home")}
            accessibilityLabel="Back to Home"
            style={{
              minHeight: 44,
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingRight: 12,
            }}
          >
            <ArrowLeft size={21} color={palette.foreground} />
            <Text style={{ fontSize: 17, fontWeight: "800", color: palette.foreground }}>
              {subTitle}
            </Text>
          </Pressable>
        ) : (
          <BrandMark />
        )}

        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Pressable
            onPress={() => setDrawerOpen(true)}
            accessibilityLabel="Open menu"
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
        {activeTab === "home" && <HomeScreen />}
        {activeTab === "exams" && <ExamsScreen />}
        {activeTab === "results" && <ResultsScreen />}
        {activeTab === "jobs" && (
          <JobsAndBlogsScreen key={contentSection} initialSegment={contentSection} />
        )}
        {activeTab === "notifications" && <NotificationsScreen />}
        {activeTab === "profile" && <ProfileScreen />}
        {activeTab === "admin" && <AdminScreen />}
        {activeTab === "updates" && <UpdatesScreen />}
        {activeTab === "portal" && <PortalScreen />}
      </View>

      <SafeAreaView edges={["bottom"]} style={{ backgroundColor: palette.background }}>
        <AnimatedTabBar
          tabs={tabs}
          activeTab={isSubView ? "home" : activeTab}
          onSelect={setActiveTab}
        />
      </SafeAreaView>
      <AppDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={navigateFromDrawer}
      />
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
