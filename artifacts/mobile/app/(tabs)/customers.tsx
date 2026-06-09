import { Feather } from "@expo/vector-icons";
import { useListCustomers } from "@workspace/api-client-react";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

function formatCurrency(value: number) {
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
  return `$${value.toFixed(0)}`;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

const AVATAR_COLORS = ["#5148e5", "#07bad5", "#10b981", "#f59e0b", "#ef4343", "#8b5cf6"];

export default function CustomersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");

  const { data: customers, isLoading, refetch } = useListCustomers({ search: search || undefined });

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad + 16,
      paddingHorizontal: 20,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      marginBottom: 14,
    },
    searchWrapper: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.muted,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
    },
    searchInput: {
      flex: 1,
      height: 42,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
      fontSize: 14,
      marginLeft: 8,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 14,
    },
    avatarText: {
      fontSize: 15,
      fontWeight: "700" as const,
      color: "#fff",
      fontFamily: "Inter_700Bold",
    },
    rowMain: { flex: 1 },
    businessName: {
      fontSize: 15,
      color: colors.foreground,
      fontFamily: "Inter_500Medium",
      marginBottom: 3,
    },
    contactName: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
    },
    rowRight: { alignItems: "flex-end" },
    outstanding: {
      fontSize: 14,
      fontWeight: "600" as const,
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
      marginBottom: 3,
    },
    label: {
      fontSize: 11,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
    },
    emptyContainer: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingTop: 80,
    },
    emptyText: {
      fontSize: 16,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 12,
    },
    loadingContainer: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.background,
    },
    bottomPad: {
      height: Platform.OS === "web" ? 100 : insets.bottom + 80,
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Customers</Text>
        <View style={styles.searchWrapper}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search customers..."
            placeholderTextColor={colors.mutedForeground}
            autoCorrect={false}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={customers ?? []}
          keyExtractor={(item) => String(item.id)}
          scrollEnabled={!!(customers && customers.length > 0)}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Feather name="users" size={40} color={colors.mutedForeground} />
              <Text style={styles.emptyText}>No customers found</Text>
            </View>
          }
          ListFooterComponent={<View style={styles.bottomPad} />}
          renderItem={({ item, index }) => {
            const avatarColor = AVATAR_COLORS[index % AVATAR_COLORS.length];
            return (
              <View style={styles.row}>
                <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
                  <Text style={styles.avatarText}>{getInitials(item.businessName)}</Text>
                </View>
                <View style={styles.rowMain}>
                  <Text style={styles.businessName} numberOfLines={1}>{item.businessName}</Text>
                  <Text style={styles.contactName}>{item.contactName}</Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={styles.outstanding}>{formatCurrency(Number(item.outstandingBalance ?? 0))}</Text>
                  <Text style={styles.label}>outstanding</Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}
