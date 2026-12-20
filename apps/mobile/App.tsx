import React from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Bell, BookOpen, Briefcase, ClipboardList, Home, Shield, User } from "lucide-react-native";
import { AppProvider, useApp } from "./src/context/AppContext";
import { AnimatedTabBar, type TabDef } from "./src/components/ClayUI";
import { AuthScreen, SplashScreen } from "./src/screens/AuthScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { ExamsScreen } from "./src/screens/ExamsScreen";
import { AttemptScreen } from "./src/screens/AttemptScreen";
import { ResultsScreen } from "./src/screens/ResultsScreen";
import { JobsAndBlogsScreen, NotificationsScreen } from "./src/screens/JobsAndAlertsScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { AdminScreen } from "./src/screens/AdminScreen";

function MainShell() {
  const {
    booting,
    isLoggedIn,
    activeAttempt,
    activeTab,
    setActiveTab,
    unreadCount,
    user,
    palette,
  } = useApp();

  if (booting) {
    return (
      <>
        <StatusBar style="light" />
        <SplashScreen />
      </>
    );
  }

  if (!isLoggedIn) {
    return (
      <>
        <StatusBar style={palette.isDark ? "light" : "dark"} />
        <AuthScreen />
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
      key: "jobs",
      labelEn: "Jobs",
      labelMr: "जाहिराती",
      icon: (c, s) => <Briefcase color={c} size={s} />,
    },
    {
      key: "notifications",
      labelEn: "Alerts",
      labelMr: "सूचना",
      badge: unreadCount,
      icon: (c, s) => <Bell color={c} size={s} />,
    },
    {
      key: "profile",
      labelEn: "Profile",
      labelMr: "प्रोफाइल",
      icon: (c, s) => <User color={c} size={s} />,
    },
  ];

  if (user?.role === "SUPER_ADMIN") {
    tabs.push({
      key: "admin",
      labelEn: "Admin",
      labelMr: "अ‍ॅडमिन",
      icon: (c, s) => <Shield color={c} size={s} />,
    });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
      <StatusBar style={palette.isDark ? "light" : "dark"} />
      <View style={{ flex: 1 }}>
        {activeTab === "home" && <HomeScreen />}
        {activeTab === "exams" && <ExamsScreen />}
        {activeTab === "results" && <ResultsScreen />}
        {activeTab === "jobs" && <JobsAndBlogsScreen />}
        {activeTab === "notifications" && <NotificationsScreen />}
        {activeTab === "profile" && <ProfileScreen />}
        {activeTab === "admin" && <AdminScreen />}
      </View>
      <SafeAreaView edges={["bottom"]} style={{ backgroundColor: palette.surface }}>
        <AnimatedTabBar tabs={tabs} activeTab={activeTab} onSelect={setActiveTab} />
      </SafeAreaView>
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
