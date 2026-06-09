import { Feather } from "@expo/vector-icons";
import {
  useGetDashboardSummary,
  useGetRecentInvoices,
} from "@workspace/api-client-react";
import React from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";

function formatCurrency(value: number) {
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
  return `$${value.toFixed(0)}`;
}

function KPICard({
  title,
  value,
  icon,
  color,
  positive,
}: {
  title: string;
  value: number;
  icon: string;
  color: string;
  positive?: boolean;
}) {
  const colors = useColors();
  const styles = StyleSheet.create({
    card: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      minWidth: "45%",
    },
    iconRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    iconBox: {
      width: 36,
      height: 36,
      borderRadius: 8,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: color + "22",
    },
    title: {
      fontSize: 11,
      color: colors.mutedForeground,
      fontFamily: "Inter_500Medium",
      letterSpacing: 0.8,
      textTransform: "uppercase",
    },
    value: {
      fontSize: 22,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      marginTop: 4,
    },
  });

  return (
    <View style={styles.card}>
      <View style={styles.iconRow}>
        <View style={styles.iconBox}>
          <Feather name={icon as any} size={18} color={color} />
        </View>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={[styles.value, positive === false ? { color: colors.destructive } : {}]}>
        {formatCurrency(value)}
      </Text>
    </View>
  );
}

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
    <View style={{ backgroundColor: cfg.bg, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
      <Text style={{ fontSize: 10, color: cfg.text, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5 }}>
        {cfg.label}
      </Text>
    </View>
  );
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const { data: summary, isLoading: summaryLoading, refetch: refetchSummary } = useGetDashboardSummary();
  const { data: recentInvoices, isLoading: invoicesLoading, refetch: refetchInvoices } = useGetRecentInvoices();
  const isLoading = summaryLoading || invoicesLoading;

  function onRefresh() {
    refetchSummary();
    refetchInvoices();
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad + 16,
      paddingHorizontal: 20,
      paddingBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    greeting: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginBottom: 2,
    },
    userName: {
      fontSize: 22,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    section: {
      paddingHorizontal: 20,
      marginTop: 24,
    },
    sectionTitle: {
      fontSize: 11,
      color: colors.mutedForeground,
      fontFamily: "Inter_600SemiBold",
      letterSpacing: 1,
      textTransform: "uppercase",
      marginBottom: 12,
    },
    kpiGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginHorizontal: 20,
      marginTop: 24,
    },
    invoiceRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    invoiceLeft: { flex: 1 },
    invoiceCustomer: {
      fontSize: 14,
      color: colors.foreground,
      fontFamily: "Inter_500Medium",
      marginBottom: 3,
    },
    invoiceNum: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
    },
    invoiceRight: { alignItems: "flex-end" },
    invoiceAmount: {
      fontSize: 15,
      fontWeight: "600" as const,
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
      marginBottom: 4,
    },
    loadingContainer: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
    alertCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.destructive + "18",
      borderWidth: 1,
      borderColor: colors.destructive + "40",
      borderRadius: colors.radius,
      padding: 14,
      gap: 12,
    },
    alertText: {
      flex: 1,
      fontSize: 13,
      color: colors.destructive,
      fontFamily: "Inter_500Medium",
    },
    bottomPad: {
      height: Platform.OS === "web" ? 100 : insets.bottom + 80,
    },
  });

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Welcome back,</Text>
        <Text style={styles.userName}>{user?.name ?? "Operator"}</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {summary && summary.overdueCount > 0 && (
          <View style={[styles.section]}>
            <Pressable style={styles.alertCard}>
              <Feather name="alert-triangle" size={18} color={colors.destructive} />
              <Text style={styles.alertText}>
                {summary.overdueCount} overdue invoice{summary.overdueCount > 1 ? "s" : ""} totalling{" "}
                {formatCurrency(summary.overdueAmount)}
              </Text>
              <Feather name="chevron-right" size={16} color={colors.destructive} />
            </Pressable>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.kpiGrid}>
            <KPICard title="Revenue" value={summary?.totalRevenue ?? 0} icon="trending-up" color={colors.success} />
            <KPICard title="Expenses" value={summary?.totalExpenses ?? 0} icon="trending-down" color={colors.destructive} positive={false} />
            <KPICard title="Net Profit" value={summary?.netProfit ?? 0} icon="bar-chart-2" color={colors.primary} />
            <KPICard title="Cash" value={summary?.cashBalance ?? 0} icon="dollar-sign" color={colors.accent} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customers</Text>
          <View style={[styles.alertCard, { backgroundColor: colors.primary + "18", borderColor: colors.primary + "40" }]}>
            <Feather name="users" size={18} color={colors.primary} />
            <Text style={[styles.alertText, { color: colors.foreground }]}>
              {summary?.totalCustomers ?? 0} active customers
            </Text>
            <View style={{ backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Text style={{ color: "#fff", fontSize: 11, fontFamily: "Inter_600SemiBold" }}>
                {formatCurrency(summary?.outstandingInvoices ?? 0)} outstanding
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Invoices</Text>
          {(recentInvoices ?? []).slice(0, 8).map((inv) => (
            <View key={inv.id} style={styles.invoiceRow}>
              <View style={styles.invoiceLeft}>
                <Text style={styles.invoiceCustomer} numberOfLines={1}>
                  {(inv as any).customerName ?? `Customer #${inv.customerId}`}
                </Text>
                <Text style={styles.invoiceNum}>{inv.invoiceNumber}</Text>
              </View>
              <View style={styles.invoiceRight}>
                <Text style={styles.invoiceAmount}>{formatCurrency(Number(inv.grandTotal))}</Text>
                <StatusBadge status={inv.status} />
              </View>
            </View>
          ))}
        </View>
        <View style={styles.bottomPad} />
      </ScrollView>
    </View>
  );
}
