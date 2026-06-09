import React from "react";
import { 
  useGetDashboardSummary, 
  useGetRevenueTrend,
  useGetRecentTransactions,
  useGetRecentInvoices,
  useGetInvoiceStatusBreakdown
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";
import { ArrowUpRight, ArrowDownRight, DollarSign, Users, FileText, Activity, CreditCard } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary();
  const { data: trendData, isLoading: isTrendLoading } = useGetRevenueTrend();
  const { data: recentTxs, isLoading: isTxLoading } = useGetRecentTransactions();
  const { data: recentInvoices, isLoading: isInvLoading } = useGetRecentInvoices();
  const { data: invoiceStatus, isLoading: isStatusLoading } = useGetInvoiceStatusBreakdown();

  const formatCurrency = (value: number | undefined) => {
    if (value === undefined) return "$0.00";
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
  };

  const STATUS_COLORS: Record<string, string> = {
    paid: 'hsl(var(--chart-3))', // emerald
    draft: 'hsl(var(--muted-foreground))',
    sent: 'hsl(var(--chart-2))', // cyan
    overdue: 'hsl(var(--destructive))', // red
    cancelled: 'hsl(var(--muted))'
  };

  const trendDataFormatted = trendData?.map(d => ({
    ...d,
    monthName: d.month.substring(0, 3)
  })) || [];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Terminal Overview</h1>
          <p className="text-muted-foreground mt-1">Real-time financial telemetry</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="border-primary/50 text-primary bg-primary/10">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse mr-2"></span>
            LIVE
          </Badge>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: "Net Profit", value: formatCurrency(summary?.netProfit), icon: Activity, color: "text-emerald-400" },
          { label: "Total Revenue", value: formatCurrency(summary?.totalRevenue), icon: ArrowUpRight, color: "text-primary" },
          { label: "Total Expenses", value: formatCurrency(summary?.totalExpenses), icon: ArrowDownRight, color: "text-destructive" },
          { label: "Cash Balance", value: formatCurrency(summary?.cashBalance), icon: DollarSign, color: "text-cyan-400" },
          { label: "Outstanding", value: formatCurrency(summary?.overdueAmount), icon: FileText, color: "text-amber-400" },
          { label: "Customers", value: summary?.totalCustomers || 0, icon: Users, color: "text-white" },
        ].map((stat, i) => (
          <Card key={i} className="glass-card border-white/5 shadow-lg relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <stat.icon className={`w-12 h-12 ${stat.color}`} />
            </div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {stat.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold font-mono ${stat.color}`}>
                {stat.value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <Card className="glass-card lg:col-span-2 shadow-xl">
          <CardHeader>
            <CardTitle>Revenue vs Expenses</CardTitle>
            <CardDescription>Trailing 12 months performance</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {isTrendLoading ? (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">Loading telemetry...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendDataFormatted} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="monthName" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(value) => `$${value/1000}k`}
                  />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: '#fff' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorRev)" />
                  <Area type="monotone" dataKey="expenses" stroke="hsl(var(--destructive))" fillOpacity={1} fill="url(#colorExp)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Invoice Status Donut */}
        <Card className="glass-card shadow-xl">
          <CardHeader>
            <CardTitle>Invoice Status</CardTitle>
            <CardDescription>Current receivable distribution</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {isStatusLoading ? (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">Loading distribution...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={invoiceStatus || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="total"
                    nameKey="status"
                    stroke="none"
                  >
                    {invoiceStatus?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.status.toLowerCase()] || STATUS_COLORS.draft} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: '#fff', borderRadius: '8px' }}
                  />
                  <Legend verticalAlign="bottom" height={36} formatter={(value) => <span className="text-white capitalize">{value}</span>}/>
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <Card className="glass-card shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              Recent Ledger Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isTxLoading ? (
                <div className="text-sm text-muted-foreground">Loading records...</div>
              ) : recentTxs?.length === 0 ? (
                <div className="text-sm text-muted-foreground">No recent transactions found.</div>
              ) : (
                recentTxs?.slice(0, 5).map((tx, i) => (
                  <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
                    <div>
                      <p className="font-medium text-sm text-white">{tx.description}</p>
                      <p className="text-xs text-muted-foreground">{new Date(tx.date).toLocaleDateString()} &middot; {tx.accountName}</p>
                    </div>
                    <div className={`font-mono text-sm font-bold ${tx.debit > 0 ? 'text-emerald-400' : 'text-white'}`}>
                      {tx.debit > 0 ? '+' : ''}{formatCurrency(tx.debit || tx.credit)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Invoices */}
        <Card className="glass-card shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Outstanding Invoices
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isInvLoading ? (
                <div className="text-sm text-muted-foreground">Loading records...</div>
              ) : recentInvoices?.length === 0 ? (
                <div className="text-sm text-muted-foreground">No recent invoices found.</div>
              ) : (
                recentInvoices?.slice(0, 5).map((inv, i) => (
                  <div key={inv.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
                    <div>
                      <p className="font-medium text-sm text-white">{inv.customerName}</p>
                      <p className="text-xs text-muted-foreground font-mono">{inv.invoiceNumber} &middot; Due {new Date(inv.dueDate).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-bold text-white">{formatCurrency(inv.grandTotal)}</p>
                      <Badge variant="outline" className={`mt-1 text-[10px] uppercase tracking-wider ${
                        inv.status === 'paid' ? 'border-emerald-500/50 text-emerald-400' : 
                        inv.status === 'overdue' ? 'border-destructive/50 text-destructive' : 
                        'border-primary/50 text-primary'
                      }`}>
                        {inv.status}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
