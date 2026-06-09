import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {
  useListInvoices,
  useMarkInvoicePaid,
  useSendInvoice,
} from "@workspace/api-client-react";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

function formatCurrency(value: number) {
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
  return `$${value.toFixed(2)}`;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const STATUS_FILTERS = [
  { key: "", label: "All" },
  { key: "draft", label: "Draft" },
  { key: "sent", label: "Sent" },
  { key: "paid", label: "Paid" },
  { key: "overdue", label: "Overdue" },
];

function StatusBadge({ status }: { status: string }) {
  const colors = useColors();
  const configs: Record<string, { bg: string; text: string; label: string }> = {
    paid: { bg: colors.success + "22", text: colors.success, label: "PAID" },
    sent: { bg: colors.primary + "22", text: colors.primary, label: "SENT" },
    draft: { bg: colors.muted, text: colors.mutedForeground, label: "DRAFT" },
    overdue: { bg: colors.destructive + "22", text: colors.destructive, label: "OVERDUE" },
  };
  const cfg = configs[status] ?? configs.draft;
  return (
    <View style={{ backgroundColor: cfg.bg, borderRadius: 4, paddingHorizontal: 7, paddingVertical: 3 }}>
      <Text style={{ fontSize: 10, color: cfg.text, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5 }}>
        {cfg.label}
      </Text>
    </View>
  );
}

export default function InvoicesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [activeFilter, setActiveFilter] = useState("");

  const { data: invoices, isLoading, refetch } = useListInvoices({ status: activeFilter || undefined });
  const sendInvoice = useSendInvoice();
  const markPaid = useMarkInvoicePaid();

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  function handleAction(id: number, status: string) {
    if (status === "draft") {
      Alert.alert("Mark as Sent", "Send this invoice to the customer?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send",
          onPress: async () => {
            await sendInvoice.mutateAsync({ id });
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            refetch();
          },
        },
      ]);
    } else if (status === "sent" || status === "overdue") {
      Alert.alert("Mark as Paid", "Record payment for this invoice?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Mark Paid",
          onPress: async () => {
            await markPaid.mutateAsync({ id });
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            refetch();
          },
        },
      ]);
    }
  }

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
    filterRow: {
      flexDirection: "row",
      gap: 8,
    },
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.muted,
    },
    filterChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterChipText: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_500Medium",
    },
    filterChipTextActive: {
      color: colors.primaryForeground,
    },
    row: {
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      flexDirection: "row",
      alignItems: "center",
    },
    rowMain: { flex: 1 },
    rowTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
    invoiceNum: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_500Medium",
    },
    amount: {
      fontSize: 16,
      fontWeight: "600" as const,
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    customerName: {
      fontSize: 14,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
      marginBottom: 6,
    },
    rowBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    dueDate: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
    },
    actionBtn: {
      marginLeft: 12,
      padding: 8,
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
        <Text style={styles.headerTitle}>Invoices</Text>
        <FlatList
          data={STATUS_FILTERS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.key}
          renderItem={({ item }) => (
            <Pressable
              style={[styles.filterChip, activeFilter === item.key && styles.filterChipActive]}
              onPress={() => setActiveFilter(item.key)}
            >
              <Text style={[styles.filterChipText, activeFilter === item.key && styles.filterChipTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          )}
        />
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={invoices ?? []}
          keyExtractor={(item) => String(item.id)}
          scrollEnabled={!!(invoices && invoices.length > 0)}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Feather name="file-text" size={40} color={colors.mutedForeground} />
              <Text style={styles.emptyText}>No invoices found</Text>
            </View>
          }
          ListFooterComponent={<View style={styles.bottomPad} />}
          renderItem={({ item }) => (
            <Pressable style={styles.row} android_ripple={{ color: colors.muted }}>
              <View style={styles.rowMain}>
                <View style={styles.rowTop}>
                  <Text style={styles.invoiceNum}>{item.invoiceNumber}</Text>
                  <Text style={styles.amount}>{formatCurrency(Number(item.grandTotal))}</Text>
                </View>
                <Text style={styles.customerName} numberOfLines={1}>
                  {(item as any).customerName ?? `Customer #${item.customerId}`}
                </Text>
                <View style={styles.rowBottom}>
                  <Text style={styles.dueDate}>Due {formatDate(item.dueDate)}</Text>
                  <StatusBadge status={item.status} />
                </View>
              </View>
              {(item.status === "draft" || item.status === "sent" || item.status === "overdue") && (
                <Pressable style={styles.actionBtn} onPress={() => handleAction(item.id, item.status)}>
                  <Feather
                    name={item.status === "draft" ? "send" : "check-circle"}
                    size={20}
                    color={item.status === "paid" ? colors.success : colors.primary}
                  />
                </Pressable>
              )}
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
