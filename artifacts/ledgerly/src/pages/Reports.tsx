import React, { useState } from "react";
import { 
  useGetTrialBalance,
  useGetProfitLoss,
  useGetBalanceSheet,
  useGetCashFlow
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart3, Loader2, Download, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Reports() {
  const [activeTab, setActiveTab] = useState("tb");
  
  // Hardcoded dates for demo
  const [dateStr, setDateStr] = useState(new Date().toISOString().split('T')[0]);
  
  const { data: tb, isLoading: isTbLoading } = useGetTrialBalance({ params: { asOfDate: dateStr } });
  const { data: pl, isLoading: isPlLoading } = useGetProfitLoss({ params: { endDate: dateStr } });
  const { data: bs, isLoading: isBsLoading } = useGetBalanceSheet({ params: { asOfDate: dateStr } });
  const { data: cf, isLoading: isCfLoading } = useGetCashFlow({ params: { endDate: dateStr } });

  const formatCurrency = (val: number | undefined) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val || 0);

  const ReportHeader = ({ title, asOf }: { title: string, asOf: string }) => (
    <div className="flex justify-between items-end mb-6 pb-4 border-b border-white/10">
      <div>
        <h2 className="text-2xl font-bold text-white uppercase tracking-wider">{title}</h2>
        <p className="text-muted-foreground font-mono mt-1">LEDGERLY SYSTEMS / AS OF {new Date(asOf).toLocaleDateString()}</p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="border-white/10 hover:bg-white/5"><Printer className="w-4 h-4 mr-2"/> Print</Button>
        <Button variant="outline" size="sm" className="border-white/10 hover:bg-white/5"><Download className="w-4 h-4 mr-2"/> Export CSV</Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <BarChart3 className="w-8 h-8 text-primary" />
            Financial Reports
          </h1>
          <p className="text-muted-foreground mt-1">Generate statutory financial statements</p>
        </div>
        <div className="flex items-center gap-3 bg-black/20 border border-white/10 p-2 rounded-lg">
          <span className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Report Date:</span>
          <Input 
            type="date" 
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
            className="w-40 h-8 bg-transparent border-white/20 font-mono text-sm"
          />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-black/20 border border-white/5 w-full justify-start rounded-b-none border-b-0 h-12">
          <TabsTrigger value="tb" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary h-9">Trial Balance</TabsTrigger>
          <TabsTrigger value="pl" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary h-9">Profit & Loss</TabsTrigger>
          <TabsTrigger value="bs" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary h-9">Balance Sheet</TabsTrigger>
          <TabsTrigger value="cf" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary h-9">Cash Flow</TabsTrigger>
        </TabsList>
        
        <Card className="glass-card shadow-xl rounded-tl-none border-t-0">
          <CardContent className="p-8">
            
            {/* TRIAL BALANCE */}
            <TabsContent value="tb" className="mt-0">
              {isTbLoading ? (
                <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : (
                <div>
                  <ReportHeader title="Trial Balance" asOf={dateStr} />
                  
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/10">
                        <TableHead className="text-white w-24">Account</TableHead>
                        <TableHead className="text-white">Name</TableHead>
                        <TableHead className="text-right text-white w-48">Debit</TableHead>
                        <TableHead className="text-right text-white w-48">Credit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="font-mono text-sm">
                      {tb?.rows.map((row, i) => (
                        <TableRow key={i} className="border-white/5 hover:bg-white/5">
                          <TableCell className="text-primary">{row.accountCode}</TableCell>
                          <TableCell className="text-muted-foreground uppercase">{row.accountName}</TableCell>
                          <TableCell className="text-right text-white">{row.debit > 0 ? formatCurrency(row.debit) : '-'}</TableCell>
                          <TableCell className="text-right text-white">{row.credit > 0 ? formatCurrency(row.credit) : '-'}</TableCell>
                        </TableRow>
                      ))}
                      <TableRow className="border-t-2 border-white/20 bg-primary/5">
                        <TableCell colSpan={2} className="font-sans font-bold text-white uppercase">Totals</TableCell>
                        <TableCell className="text-right font-bold text-primary">{formatCurrency(tb?.totalDebit)}</TableCell>
                        <TableCell className="text-right font-bold text-primary">{formatCurrency(tb?.totalCredit)}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                  
                  <div className="mt-6 flex justify-end">
                    {tb?.isBalanced ? (
                      <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 text-sm px-4 py-1">ACCOUNTS BALANCED</Badge>
                    ) : (
                      <Badge className="bg-destructive/20 text-destructive border border-destructive/50 text-sm px-4 py-1">OUT OF BALANCE</Badge>
                    )}
                  </div>
                </div>
              )}
            </TabsContent>

            {/* PROFIT & LOSS */}
            <TabsContent value="pl" className="mt-0">
              {isPlLoading ? (
                <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : (
                <div>
                  <ReportHeader title="Profit & Loss Statement" asOf={dateStr} />
                  
                  <div className="max-w-3xl mx-auto font-mono text-sm space-y-8">
                    {/* Revenue */}
                    <div>
                      <h3 className="text-white font-sans font-bold uppercase tracking-wider mb-2 border-b border-white/10 pb-1">Operating Revenue</h3>
                      <div className="space-y-1">
                        {pl?.revenueItems.map((item, i) => (
                          <div key={i} className="flex justify-between py-1 px-2 hover:bg-white/5">
                            <span className="text-muted-foreground">{item.accountName}</span>
                            <span className="text-white">{formatCurrency(item.amount)}</span>
                          </div>
                        ))}
                        <div className="flex justify-between py-2 px-2 border-t border-white/10 font-bold bg-primary/5">
                          <span className="text-primary font-sans uppercase">Total Revenue</span>
                          <span className="text-primary">{formatCurrency(pl?.revenue)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Expenses */}
                    <div>
                      <h3 className="text-white font-sans font-bold uppercase tracking-wider mb-2 border-b border-white/10 pb-1">Operating Expenses</h3>
                      <div className="space-y-1">
                        {pl?.expenseItems.map((item, i) => (
                          <div key={i} className="flex justify-between py-1 px-2 hover:bg-white/5">
                            <span className="text-muted-foreground">{item.accountName}</span>
                            <span className="text-white">{formatCurrency(item.amount)}</span>
                          </div>
                        ))}
                        <div className="flex justify-between py-2 px-2 border-t border-white/10 font-bold bg-destructive/10">
                          <span className="text-destructive font-sans uppercase">Total Expenses</span>
                          <span className="text-destructive">{formatCurrency(pl?.expenses)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Net */}
                    <div className={`flex justify-between py-4 px-4 border-y-2 font-bold text-lg ${pl && pl.netProfit >= 0 ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' : 'border-destructive/50 bg-destructive/10 text-destructive'}`}>
                      <span className="font-sans uppercase">Net Profit (Loss)</span>
                      <span>{formatCurrency(pl?.netProfit)}</span>
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>

            {/* BALANCE SHEET */}
            <TabsContent value="bs" className="mt-0">
               {isBsLoading ? (
                <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : (
                <div>
                  <ReportHeader title="Statement of Financial Position" asOf={dateStr} />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 font-mono text-sm">
                    {/* Assets */}
                    <div>
                      <h3 className="text-white font-sans font-bold uppercase tracking-wider mb-2 border-b border-white/10 pb-1 text-lg">Assets</h3>
                      <div className="space-y-1">
                        {bs?.assets.map((item, i) => (
                          <div key={i} className="flex justify-between py-1 px-2 hover:bg-white/5">
                            <span className="text-muted-foreground">{item.accountName}</span>
                            <span className="text-white">{formatCurrency(item.amount)}</span>
                          </div>
                        ))}
                        <div className="flex justify-between py-3 px-2 border-t-2 border-white/20 font-bold bg-primary/10 mt-4">
                          <span className="text-primary font-sans uppercase">Total Assets</span>
                          <span className="text-primary">{formatCurrency(bs?.totalAssets)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Liabilities & Equity */}
                    <div className="space-y-8">
                      <div>
                        <h3 className="text-white font-sans font-bold uppercase tracking-wider mb-2 border-b border-white/10 pb-1 text-lg">Liabilities</h3>
                        <div className="space-y-1">
                          {bs?.liabilities.map((item, i) => (
                            <div key={i} className="flex justify-between py-1 px-2 hover:bg-white/5">
                              <span className="text-muted-foreground">{item.accountName}</span>
                              <span className="text-white">{formatCurrency(item.amount)}</span>
                            </div>
                          ))}
                          <div className="flex justify-between py-2 px-2 border-t border-white/10 font-bold bg-white/5">
                            <span className="text-white font-sans uppercase">Total Liabilities</span>
                            <span className="text-white">{formatCurrency(bs?.totalLiabilities)}</span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h3 className="text-white font-sans font-bold uppercase tracking-wider mb-2 border-b border-white/10 pb-1 text-lg">Equity</h3>
                        <div className="space-y-1">
                          {bs?.equity.map((item, i) => (
                            <div key={i} className="flex justify-between py-1 px-2 hover:bg-white/5">
                              <span className="text-muted-foreground">{item.accountName}</span>
                              <span className="text-white">{formatCurrency(item.amount)}</span>
                            </div>
                          ))}
                          <div className="flex justify-between py-2 px-2 border-t border-white/10 font-bold bg-white/5">
                            <span className="text-white font-sans uppercase">Total Equity</span>
                            <span className="text-white">{formatCurrency(bs?.totalEquity)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between py-3 px-2 border-t-2 border-white/20 font-bold bg-primary/10">
                        <span className="text-primary font-sans uppercase">Total Liab. & Equity</span>
                        <span className="text-primary">{formatCurrency((bs?.totalLiabilities || 0) + (bs?.totalEquity || 0))}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>

            {/* CASH FLOW */}
            <TabsContent value="cf" className="mt-0">
               {isCfLoading ? (
                <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : (
                <div>
                  <ReportHeader title="Statement of Cash Flows" asOf={dateStr} />
                  
                  <div className="max-w-3xl mx-auto font-mono text-sm space-y-6">
                    <div className="flex justify-between py-2 border-b border-white/10">
                      <span className="font-sans font-bold text-white uppercase tracking-wider">Cash Flow from Operating Activities</span>
                      <span className="text-white font-bold">{formatCurrency(cf?.operating)}</span>
                    </div>
                    
                    <div className="flex justify-between py-2 border-b border-white/10">
                      <span className="font-sans font-bold text-white uppercase tracking-wider">Cash Flow from Investing Activities</span>
                      <span className="text-white font-bold">{formatCurrency(cf?.investing)}</span>
                    </div>
                    
                    <div className="flex justify-between py-2 border-b border-white/10">
                      <span className="font-sans font-bold text-white uppercase tracking-wider">Cash Flow from Financing Activities</span>
                      <span className="text-white font-bold">{formatCurrency(cf?.financing)}</span>
                    </div>

                    <div className={`flex justify-between py-4 px-4 border-y-2 font-bold text-lg mt-8 ${cf && cf.netChange >= 0 ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' : 'border-destructive/50 bg-destructive/10 text-destructive'}`}>
                      <span className="font-sans uppercase">Net Change in Cash</span>
                      <span>{formatCurrency(cf?.netChange)}</span>
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>

          </CardContent>
        </Card>
      </Tabs>
    </div>
  );
}
