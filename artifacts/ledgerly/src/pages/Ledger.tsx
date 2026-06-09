import React, { useState } from "react";
import { 
  useListLedgerTransactions,
  useListAccounts
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Book, Loader2, Filter } from "lucide-react";

export default function Ledger() {
  const [search, setSearch] = useState("");
  const [accountId, setAccountId] = useState<string>("all");
  
  const { data: accounts } = useListAccounts();
  const { data: transactions, isLoading } = useListLedgerTransactions({
    params: {
      accountId: accountId !== "all" ? parseInt(accountId) : undefined,
      search: search || undefined
    }
  });

  const formatCurrency = (val: number | undefined) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val || 0);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <Book className="w-8 h-8 text-primary" />
            General Ledger
          </h1>
          <p className="text-muted-foreground mt-1">Immutable log of all financial transactions</p>
        </div>
      </div>

      <Card className="glass-card shadow-xl">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search description or reference..." 
                className="pl-9 bg-black/20 border-white/10 focus-visible:ring-primary font-mono text-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-full sm:w-64 flex items-center gap-2 bg-black/20 border border-white/10 rounded-md px-3 h-10">
              <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
              <Select value={accountId} onValueChange={setAccountId}>
                <SelectTrigger className="border-0 bg-transparent shadow-none focus:ring-0 px-0 h-auto font-mono text-sm">
                  <SelectValue placeholder="All Accounts" />
                </SelectTrigger>
                <SelectContent className="bg-popover border-white/10">
                  <SelectItem value="all">All Accounts</SelectItem>
                  {accounts?.map(a => (
                    <SelectItem key={a.id} value={a.id.toString()} className="font-mono">
                      {a.code} - {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-hidden">
            <Table>
              <TableHeader className="bg-white/5">
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="text-white w-32">Date</TableHead>
                  <TableHead className="text-white w-40">Account</TableHead>
                  <TableHead className="text-white">Description</TableHead>
                  <TableHead className="text-white w-32">Reference</TableHead>
                  <TableHead className="text-right text-white w-32">Debit</TableHead>
                  <TableHead className="text-right text-white w-32">Credit</TableHead>
                  <TableHead className="text-right text-white w-32 bg-primary/5">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                      Loading ledger entries...
                    </TableCell>
                  </TableRow>
                ) : transactions?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      No transactions found.
                    </TableCell>
                  </TableRow>
                ) : (
                  transactions?.map((tx) => (
                    <TableRow key={tx.id} className="border-white/10 hover:bg-white/5 transition-colors font-mono text-sm">
                      <TableCell className="text-muted-foreground">{new Date(tx.date).toLocaleDateString()}</TableCell>
                      <TableCell className="text-primary truncate max-w-[150px]" title={tx.accountName}>{tx.accountName}</TableCell>
                      <TableCell className="text-white font-sans truncate max-w-[300px]" title={tx.description}>{tx.description}</TableCell>
                      <TableCell className="text-muted-foreground">{tx.reference}</TableCell>
                      <TableCell className="text-right text-emerald-400">{tx.debit > 0 ? formatCurrency(tx.debit) : ''}</TableCell>
                      <TableCell className="text-right text-destructive">{tx.credit > 0 ? formatCurrency(tx.credit) : ''}</TableCell>
                      <TableCell className="text-right text-white font-bold bg-primary/5 border-l border-white/5">
                        {formatCurrency(tx.runningBalance)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
