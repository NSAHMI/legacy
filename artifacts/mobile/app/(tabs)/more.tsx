import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import {
  useListNotifications,
  useMarkNotificationRead,
} from "@workspace/api-client-react";
import React from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function MoreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();

  const { data: notifications, refetch } = useListNotifications();
  const markRead = useMarkNotificationRead();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const unreadCount = (notifications ?? []).filter((n) => !n.isRead).length;

  async function handleMarkRead(id: number) {
    await markRead.mutateAsync({ id });
    refetch();
  }

  async function handleLogout() {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          router.replace("/login");
        },
      },
    ]);
  }

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad + 16,
      paddingHorizontal: 20,
      paddingBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    userCard: {
      marginHorizontal: 20,
      marginTop: 20,
      backgroundColor: colors.card,
      borderRadius: colors.radius + 2,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 18,
      flexDirection: "row",
      alignItems: "center",
    },
    avatar: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 14,
    },
    avatarText: {
      fontSize: 20,
      fontWeight: "700" as const,
      color: "#fff",
      fontFamily: "Inter_700Bold",
    },
    userName: {
      fontSize: 17,
      fontWeight: "600" as const,
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    userEmail: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    roleBadge: {
      backgroundColor: colors.primary + "22",
      borderRadius: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      marginTop: 6,
      alignSelf: "flex-start",
    },
    roleText: {
      fontSize: 11,
      color: colors.primary,
      fontFamily: "Inter_600SemiBold",
      letterSpacing: 0.5,
      textTransform: "uppercase",
    },
    section: { marginTop: 24, paddingHorizontal: 20 },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 11,
      color: colors.mutedForeground,
      fontFamily: "Inter_600SemiBold",
      letterSpacing: 1,
      textTransform: "uppercase",
    },
    badge: {
      backgroundColor: colors.destructive,
      borderRadius: 10,
      width: 20,
      height: 20,
      alignItems: "center",
      justifyContent: "center",
    },
    badgeText: {
      fontSize: 11,
      color: "#fff",
      fontFamily: "Inter_700Bold",
    },
    notifCard: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    notifRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      padding: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border + "60",
    },
    unreadDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
      marginTop: 5,
      marginRight: 10,
    },
    readDot: {
      width: 8,
      height: 8,
      marginRight: 10,
    },
    notifContent: { flex: 1 },
    notifTitle: {
      fontSize: 13,
      color: colors.foreground,
      fontFamily: "Inter_500Medium",
      marginBottom: 3,
    },
    notifMessage: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      lineHeight: 17,
    },
    logoutBtn: {
      marginHorizontal: 20,
      marginTop: 24,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      backgroundColor: colors.destructive + "18",
      borderWidth: 1,
      borderColor: colors.destructive + "40",
      borderRadius: colors.radius,
      paddingVertical: 14,
    },
    logoutText: {
      fontSize: 15,
      color: colors.destructive,
      fontFamily: "Inter_600SemiBold",
    },
    bottomPad: {
      height: Platform.OS === "web" ? 100 : insets.bottom + 80,
    },
  });

  function getInitials(name: string) {
    return name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>More</Text>
      </View>

      <View style={styles.userCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitials(user?.name ?? "U")}</Text>
        </View>
        <View>
          <Text style={styles.userName}>{user?.name ?? "User"}</Text>
          <Text style={styles.userEmail}>{user?.email ?? ""}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{user?.role ?? "viewer"}</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>

        <View style={styles.notifCard}>
          {(notifications ?? []).length === 0 ? (
            <View style={{ padding: 24, alignItems: "center" }}>
              <Feather name="bell" size={28} color={colors.mutedForeground} />
              <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 8 }}>
                No notifications
              </Text>
            </View>
          ) : (
            (notifications ?? []).map((notif, index) => (
              <Pressable
                key={notif.id}
                style={styles.notifRow}
                onPress={() => !notif.isRead && handleMarkRead(notif.id)}
              >
                {notif.isRead ? (
                  <View style={styles.readDot} />
                ) : (
                  <View style={styles.unreadDot} />
                )}
                <View style={styles.notifContent}>
                  <Text style={[styles.notifTitle, notif.isRead && { color: colors.mutedForeground }]}>
                    {notif.title}
                  </Text>
                  <Text style={styles.notifMessage} numberOfLines={2}>
                    {notif.message}
                  </Text>
                </View>
                {!notif.isRead && (
                  <Feather name="check" size={14} color={colors.primary} style={{ marginLeft: 8 }} />
                )}
              </Pressable>
            ))
          )}
        </View>
      </View>

      <Pressable style={({ pressed }) => [styles.logoutBtn, { opacity: pressed ? 0.8 : 1 }]} onPress={handleLogout}>
        <Feather name="log-out" size={18} color={colors.destructive} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>

      <View style={styles.bottomPad} />
    </ScrollView>
  );
}
