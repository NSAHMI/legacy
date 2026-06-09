import { Feather } from "@expo/vector-icons";
import {
  useGetBalanceSheet,
  useGetProfitLoss,
  useGetTrialBalance,
} from "@workspace/api-client-react";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

function formatCurrency(value: number) {
  if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
  if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
  return `$${Math.abs(value).toFixed(2)}`;
}

const TABS = [
  { key: "pl", label: "P&L" },
  { key: "balance", label: "Balance Sheet" },
  { key: "trial", label: "Trial Balance" },
];

function ReportRow({ label, value, indent = false, highlight = false, positive }: {
  label: string;
  value: number;
  indent?: boolean;
  highlight?: boolean;
  positive?: boolean;
}) {
  const colors = useColors();
  const isNeg = value < 0;
  const valueColor = highlight
    ? (value >= 0 ? colors.success : colors.destructive)
    : positive !== undefined
    ? (positive ? colors.success : colors.destructive)
    : colors.foreground;

  return (
    <View style={{
      flexDirection: "row",
      justifyContent: "space-between",
      paddingVertical: 10,
      paddingHorizontal: indent ? 32 : 0,
      borderBottomWidth: 1,
      borderBottomColor: highlight ? colors.border : colors.border + "80",
      backgroundColor: highlight ? colors.muted : "transparent",
      paddingLeft: indent ? 32 : 0,
    }}>
      <Text style={{
        flex: 1,
        fontSize: highlight ? 14 : 13,
        color: highlight ? colors.foreground : colors.mutedForeground,
        fontFamily: highlight ? "Inter_600SemiBold" : "Inter_400Regular",
        fontWeight: highlight ? "600" : "400",
      }}>{label}</Text>
      <Text style={{
        fontSize: highlight ? 14 : 13,
        color: valueColor,
        fontFamily: highlight ? "Inter_700Bold" : "Inter_500Medium",
        fontWeight: highlight ? "700" : "500",
      }}>
        {isNeg ? "-" : ""}{formatCurrency(Math.abs(value))}
      </Text>
    </View>
  );
}

export default function ReportsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState("pl");

  const { data: plData, isLoading: plLoading } = useGetProfitLoss({});
  const { data: bsData, isLoading: bsLoading } = useGetBalanceSheet({});
  const { data: tbData, isLoading: tbLoading } = useGetTrialBalance({});

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const isLoading = plLoading || bsLoading || tbLoading;

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad + 16,
      paddingHorizontal: 20,
      paddingBottom: 0,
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
    tabRow: {
      flexDirection: "row",
    },
    tab: {
      flex: 1,
      paddingVertical: 12,
      alignItems: "center",
      borderBottomWidth: 2,
      borderBottomColor: "transparent",
    },
    tabActive: {
      borderBottomColor: colors.primary,
    },
    tabText: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_500Medium",
    },
    tabTextActive: {
      color: colors.primary,
      fontFamily: "Inter_600SemiBold",
    },
    content: { flex: 1 },
    section: {
      paddingHorizontal: 20,
      marginTop: 20,
    },
    sectionTitle: {
      fontSize: 11,
      color: colors.mutedForeground,
      fontFamily: "Inter_600SemiBold",
      letterSpacing: 1,
      textTransform: "uppercase",
      marginBottom: 12,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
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
        <Text style={styles.headerTitle}>Reports</Text>
        <View style={styles.tabRow}>
          {TABS.map((t) => (
            <Pressable
              key={t.key}
              style={[styles.tab, activeTab === t.key && styles.tabActive]}
              onPress={() => setActiveTab(t.key)}
            >
              <Text style={[styles.tabText, activeTab === t.key && styles.tabTextActive]}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <ScrollView style={styles.content}>
          {activeTab === "pl" && plData && (
            <>
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Income</Text>
                <View style={styles.card}>
                  {plData.income.map((row, i) => (
                    <ReportRow key={i} label={row.accountName} value={Number(row.amount)} indent />
                  ))}
                  <ReportRow label="Total Revenue" value={Number(plData.totalRevenue)} highlight />
                </View>
              </View>
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Expenses</Text>
                <View style={styles.card}>
                  {plData.expenses.map((row, i) => (
                    <ReportRow key={i} label={row.accountName} value={Number(row.amount)} indent />
                  ))}
                  <ReportRow label="Total Expenses" value={Number(plData.totalExpenses)} highlight />
                </View>
              </View>
              <View style={styles.section}>
                <View style={styles.card}>
                  <ReportRow
                    label="Net Profit / Loss"
                    value={Number(plData.netProfit)}
                    highlight
                    positive={Number(plData.netProfit) >= 0}
                  />
                </View>
              </View>
            </>
          )}

          {activeTab === "balance" && bsData && (
            <>
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Assets</Text>
                <View style={styles.card}>
                  {bsData.assets.map((row, i) => (
                    <ReportRow key={i} label={row.accountName} value={Number(row.balance)} indent />
                  ))}
                  <ReportRow label="Total Assets" value={Number(bsData.totalAssets)} highlight />
                </View>
              </View>
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Liabilities</Text>
                <View style={styles.card}>
                  {bsData.liabilities.map((row, i) => (
                    <ReportRow key={i} label={row.accountName} value={Number(row.balance)} indent />
                  ))}
                  <ReportRow label="Total Liabilities" value={Number(bsData.totalLiabilities)} highlight />
                </View>
              </View>
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Equity</Text>
                <View style={styles.card}>
                  {bsData.equity.map((row, i) => (
                    <ReportRow key={i} label={row.accountName} value={Number(row.balance)} indent />
                  ))}
                  <ReportRow label="Total Equity" value={Number(bsData.totalEquity)} highlight />
                </View>
              </View>
            </>
          )}

          {activeTab === "trial" && tbData && (
            <View style={styles.section}>
              <View style={styles.card}>
                {tbData.accounts.map((row, i) => (
                  <View
                    key={i}
                    style={{
                      flexDirection: "row",
                      paddingVertical: 10,
                      paddingHorizontal: 16,
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border + "80",
                    }}
                  >
                    <Text style={{ flex: 2, fontSize: 13, color: colors.foreground, fontFamily: "Inter_400Regular" }}>
                      {row.accountName}
                    </Text>
                    <Text style={{ flex: 1, textAlign: "right", fontSize: 13, color: colors.success, fontFamily: "Inter_500Medium" }}>
                      {Number(row.debit) > 0 ? formatCurrency(Number(row.debit)) : "–"}
                    </Text>
                    <Text style={{ flex: 1, textAlign: "right", fontSize: 13, color: colors.destructive, fontFamily: "Inter_500Medium" }}>
                      {Number(row.credit) > 0 ? formatCurrency(Number(row.credit)) : "–"}
                    </Text>
                  </View>
                ))}
                <View style={{ flexDirection: "row", paddingVertical: 12, paddingHorizontal: 16, backgroundColor: colors.muted }}>
                  <Text style={{ flex: 2, fontSize: 13, color: colors.foreground, fontFamily: "Inter_700Bold" }}>TOTALS</Text>
                  <Text style={{ flex: 1, textAlign: "right", fontSize: 13, color: colors.success, fontFamily: "Inter_700Bold" }}>
                    {formatCurrency(Number(tbData.totalDebits))}
                  </Text>
                  <Text style={{ flex: 1, textAlign: "right", fontSize: 13, color: colors.destructive, fontFamily: "Inter_700Bold" }}>
                    {formatCurrency(Number(tbData.totalCredits))}
                  </Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.bottomPad} />
        </ScrollView>
      )}
    </View>
  );
}
