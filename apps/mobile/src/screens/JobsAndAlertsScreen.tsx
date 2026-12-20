import React, { useState } from "react";
import { Linking, Modal, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Bell,
  BellRing,
  BookOpen,
  Briefcase,
  CheckCheck,
  ExternalLink,
  ShieldCheck,
} from "lucide-react-native";
import type { BlogPostDto } from "@mahaexam/shared";
import { useApp } from "../context/AppContext";
import { AnimatedLiveBadge, AnimatedStagger, ClayButton, ClayCard } from "../components/ClayUI";
import { RADIUS } from "../theme/tokens";

export function JobsAndBlogsScreen() {
  const { palette, isMarathi, jobs, blogs } = useApp();
  const [segment, setSegment] = useState<"jobs" | "blogs">("jobs");
  const [openBlog, setOpenBlog] = useState<BlogPostDto | null>(null);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}>
        <Text style={{ fontSize: 22, fontWeight: "900", color: palette.foreground }}>
          {isMarathi ? "भरती जाहिराती व अभ्यास लेख" : "Govt Jobs & Study Guides"}
        </Text>

        {/* Segment Toggle */}
        <ClayCard padding={6}>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {[
              {
                key: "jobs" as const,
                label: isMarathi ? `भरती (${jobs.length})` : `Jobs (${jobs.length})`,
                icon: (
                  <Briefcase
                    size={16}
                    color={segment === "jobs" ? "#fff" : palette.mutedForeground}
                  />
                ),
              },
              {
                key: "blogs" as const,
                label: isMarathi ? `मार्गदर्शन (${blogs.length})` : `Blogs (${blogs.length})`,
                icon: (
                  <BookOpen
                    size={16}
                    color={segment === "blogs" ? "#fff" : palette.mutedForeground}
                  />
                ),
              },
            ].map((s) => {
              const active = segment === s.key;
              return (
                <Pressable
                  key={s.key}
                  onPress={() => setSegment(s.key)}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    borderRadius: 14,
                    backgroundColor: active ? palette.primary : "transparent",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  {s.icon}
                  <Text
                    style={{
                      fontWeight: "800",
                      fontSize: 13,
                      color: active ? "#fff" : palette.mutedForeground,
                    }}
                  >
                    {s.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ClayCard>

        {segment === "jobs"
          ? jobs.map((job, idx) => (
              <AnimatedStagger key={job.id} index={idx}>
                <ClayCard>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "800", color: palette.primary }}>
                      {isMarathi ? job.departmentMr || job.department : job.department}
                    </Text>
                    <AnimatedLiveBadge label={job.status} color={palette.success} />
                  </View>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "800",
                      color: palette.foreground,
                      marginTop: 8,
                    }}
                  >
                    {isMarathi ? job.titleMr || job.title : job.title}
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      color: palette.mutedForeground,
                      marginTop: 6,
                      lineHeight: 19,
                    }}
                  >
                    {isMarathi ? job.descriptionMr || job.description : job.description}
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                    <TagBadge text={`${isMarathi ? "पदे:" : "Posts:"} ${job.vacancies}`} />
                    <TagBadge
                      text={`${isMarathi ? "अंतिम दिनांक:" : "Last Date:"} ${job.lastDate}`}
                    />
                  </View>
                  {job.officialUrl ? (
                    <ClayButton
                      title={isMarathi ? "अधिकृत संकेतस्थळ पहा" : "Open Official Notice"}
                      icon={<ExternalLink size={16} color="#FFFFFF" />}
                      onPress={() => Linking.openURL(job.officialUrl!)}
                      style={{ marginTop: 12 }}
                    />
                  ) : null}
                </ClayCard>
              </AnimatedStagger>
            ))
          : blogs.map((blog, idx) => (
              <AnimatedStagger key={blog.id} index={idx}>
                <ClayCard onPress={() => setOpenBlog(blog)}>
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
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "800",
                          color: palette.onPrimaryContainer,
                        }}
                      >
                        {blog.category}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11, color: palette.mutedForeground }}>
                      {blog.authorName}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "800",
                      color: palette.foreground,
                      marginTop: 8,
                    }}
                  >
                    {isMarathi ? blog.titleMr || blog.title : blog.title}
                  </Text>
                  {blog.excerpt ? (
                    <Text
                      numberOfLines={3}
                      style={{
                        fontSize: 13,
                        color: palette.mutedForeground,
                        marginTop: 5,
                        lineHeight: 19,
                      }}
                    >
                      {blog.excerpt}
                    </Text>
                  ) : null}
                </ClayCard>
              </AnimatedStagger>
            ))}
      </ScrollView>

      <Modal
        visible={Boolean(openBlog)}
        animationType="slide"
        onRequestClose={() => setOpenBlog(null)}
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
              onPress={() => setOpenBlog(null)}
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
            >
              <ArrowLeft size={22} color={palette.foreground} />
            </Pressable>
            <Text
              style={{ fontSize: 17, fontWeight: "900", color: palette.foreground, flex: 1 }}
              numberOfLines={1}
            >
              {openBlog ? (isMarathi ? openBlog.titleMr || openBlog.title : openBlog.title) : ""}
            </Text>
          </View>
          {openBlog ? (
            <ScrollView contentContainerStyle={{ padding: 18, gap: 12 }}>
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: "900",
                  color: palette.foreground,
                  lineHeight: 28,
                }}
              >
                {isMarathi ? openBlog.titleMr || openBlog.title : openBlog.title}
              </Text>
              <Text style={{ fontSize: 15, color: palette.foreground, lineHeight: 24 }}>
                {isMarathi ? openBlog.contentMr || openBlog.content : openBlog.content}
              </Text>
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>
    </View>
  );
}

export function NotificationsScreen() {
  const {
    palette,
    isMarathi,
    notifications,
    unreadCount,
    notificationsLoading,
    notifPermissionGranted,
    requestOsNotificationPermission,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    sendDeviceTestNotification,
  } = useApp();

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}
      refreshControl={
        <RefreshControl refreshing={notificationsLoading} onRefresh={refreshNotifications} />
      }
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View>
          <Text style={{ fontSize: 22, fontWeight: "900", color: palette.foreground }}>
            {isMarathi ? "सूचना केंद्र" : "Notification Center"}
          </Text>
          <Text style={{ fontSize: 13, color: palette.mutedForeground }}>
            {unreadCount} {isMarathi ? "न वाचलेल्या सूचना" : "unread alerts"}
          </Text>
        </View>
        {unreadCount > 0 ? (
          <Pressable
            onPress={markAllNotificationsRead}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              backgroundColor: palette.primaryContainer,
            }}
          >
            <CheckCheck size={16} color={palette.onPrimaryContainer} />
            <Text style={{ fontSize: 12, fontWeight: "800", color: palette.onPrimaryContainer }}>
              {isMarathi ? "सर्व वाचले" : "Mark All Read"}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* OS Notification Permission & Test Card */}
      <ClayCard
        backgroundColor={notifPermissionGranted ? `${palette.success}12` : `${palette.secondary}15`}
        borderColor={notifPermissionGranted ? `${palette.success}55` : `${palette.secondary}55`}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <ShieldCheck
            size={24}
            color={notifPermissionGranted ? palette.success : palette.secondary}
          />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: "800", color: palette.foreground }}>
              {notifPermissionGranted
                ? isMarathi
                  ? "अँड्रॉइड पुश नोटिफिकेशन्स सक्रिय आहेत"
                  : "Device Push Notifications Active"
                : isMarathi
                  ? "नोटिफिकेशन परवानगी आवश्यक आहे"
                  : "Enable Notification Permission"}
            </Text>
            <Text style={{ fontSize: 12, color: palette.mutedForeground, marginTop: 2 }}>
              {isMarathi
                ? "परीक्षा रिमाइंडर्स, भरती जाहिराती व ऑटो-अपडेट्स त्वरित मिळवा."
                : "Receive instant status bar alerts for exams, results & updates."}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
          {!notifPermissionGranted ? (
            <ClayButton
              title={isMarathi ? "परवानगी द्या" : "Allow Notifications"}
              color={palette.secondary}
              onPress={requestOsNotificationPermission}
              style={{ flex: 1 }}
            />
          ) : null}
          <ClayButton
            title={isMarathi ? "चाचणी सूचना पाठवा" : "Send Test Alert"}
            icon={<BellRing size={17} color="#FFFFFF" />}
            onPress={sendDeviceTestNotification}
            style={{ flex: 1 }}
          />
        </View>
      </ClayCard>

      {notifications.length === 0 ? (
        <ClayCard>
          <View style={{ alignItems: "center", paddingVertical: 26, gap: 10 }}>
            <Bell size={40} color={palette.mutedForeground} />
            <Text style={{ fontSize: 15, fontWeight: "800", color: palette.foreground }}>
              {isMarathi ? "सध्या कोणतीही नवीन सूचना नाही" : "All Caught Up"}
            </Text>
          </View>
        </ClayCard>
      ) : (
        notifications.map((n, idx) => {
          const unread = !n.readAt;
          return (
            <AnimatedStagger key={n.id} index={idx}>
              <ClayCard
                onPress={() => unread && markNotificationRead(n.id)}
                backgroundColor={unread ? palette.primaryContainer : palette.surface}
                borderColor={unread ? palette.primary : palette.border}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "800", color: palette.primary }}>
                    {n.type}
                  </Text>
                  {unread ? <AnimatedLiveBadge label="NEW" color={palette.secondary} /> : null}
                </View>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "800",
                    color: palette.foreground,
                    marginTop: 6,
                  }}
                >
                  {n.title}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: palette.mutedForeground,
                    marginTop: 4,
                    lineHeight: 19,
                  }}
                >
                  {n.message}
                </Text>
              </ClayCard>
            </AnimatedStagger>
          );
        })
      )}
    </ScrollView>
  );
}

function TagBadge({ text }: { text: string }) {
  const { palette } = useApp();
  return (
    <View
      style={{
        backgroundColor: palette.muted,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: "700", color: palette.foreground }}>{text}</Text>
    </View>
  );
}
