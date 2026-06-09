import React, { useState } from "react";
import { 
  useListAccounts, 
  useCreateAccount, 
  useUpdateAccount,
  getListAccountsQueryKey,
  AccountType,
  AccountInputType,
  AccountUpdateType
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Search, Plus, Pencil, Loader2, Landmark, CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Accounts() {
  const [search, setSearch] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: accounts, isLoading } = useListAccounts();

  const createAccount = useCreateAccount();
  const updateAccount = useUpdateAccount();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [formData, setFormData] = useState<{
    code: string;
    name: string;
    type: AccountInputType | AccountUpdateType;
    description: string;
    isActive?: boolean;
  }>({
    code: "",
    name: "",
    type: "asset",
    description: "",
    isActive: true
  });

  const handleOpenDialog = (account?: any) => {
    if (account) {
      setEditingId(account.id);
      setFormData({
        code: account.code,
        name: account.name,
        type: account.type as AccountUpdateType,
        description: account.description || "",
        isActive: account.isActive
      });
    } else {
      setEditingId(null);
      setFormData({
        code: "",
        name: "",
        type: "asset",
        description: "",
      });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateAccount.mutate(
        { id: editingId, data: formData as any },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() });
            toast({ title: "Account updated successfully" });
            setIsDialogOpen(false);
          }
        }
      );
    } else {
      createAccount.mutate(
        { data: formData as any },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() });
            toast({ title: "Account created successfully" });
            setIsDialogOpen(false);
          }
        }
      );
    }
  };

  const formatCurrency = (val: number | undefined) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val || 0);

  const filteredAccounts = accounts?.filter(a => 
    a.name.toLowerCase().includes(search.toLowerCase()) || 
    a.code.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const types = ['asset', 'liability', 'equity', 'income', 'expense'] as const;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <Landmark className="w-8 h-8 text-primary" />
            Chart of Accounts
          </h1>
          <p className="text-muted-foreground mt-1">Manage standard accounting classifications and balances</p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="shadow-[0_0_15px_rgba(79,70,229,0.3)]">
          <Plus className="w-4 h-4 mr-2" />
          New Account
        </Button>
      </div>

      <Card className="glass-card shadow-xl">
        <CardHeader className="pb-4">
          <div className="flex items-center">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search by code or name..." 
                className="pl-9 bg-black/20 border-white/10 focus-visible:ring-primary font-mono"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="bg-black/20 border border-white/5 mb-6">
              <TabsTrigger value="all" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">All Accounts</TabsTrigger>
              {types.map(t => (
                <TabsTrigger key={t} value={t} className="capitalize data-[state=active]:bg-primary/20 data-[state=active]:text-primary">{t}s</TabsTrigger>
              ))}
            </TabsList>
            
            {['all', ...types].map(tabValue => (
              <TabsContent key={tabValue} value={tabValue} className="mt-0">
                <div className="rounded-md border border-white/10 overflow-hidden">
                  <Table>
                    <TableHeader className="bg-white/5">
                      <TableRow className="border-white/10 hover:bg-transparent">
                        <TableHead className="text-white w-24">Code</TableHead>
                        <TableHead className="text-white">Account Name</TableHead>
                        <TableHead className="text-white">Type</TableHead>
                        <TableHead className="text-white">Status</TableHead>
                        <TableHead className="text-right text-white">Current Balance</TableHead>
                        <TableHead className="w-[60px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                        <TableRow>
                          <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                            Loading accounts...
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredAccounts
                          .filter(a => tabValue === 'all' || a.type === tabValue)
                          .map((account) => (
                          <TableRow key={account.id} className="border-white/10 hover:bg-white/5 transition-colors group">
                            <TableCell className="font-mono text-primary font-medium">{account.code}</TableCell>
                            <TableCell className="text-white font-medium">
                              {account.name}
                              {account.description && <p className="text-xs text-muted-foreground font-normal">{account.description}</p>}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="capitalize border-white/10 text-muted-foreground">
                                {account.type}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {account.isActive ? (
                                <span className="flex items-center text-xs text-emerald-400 gap-1"><CheckCircle2 className="w-3 h-3"/> Active</span>
                              ) : (
                                <span className="flex items-center text-xs text-muted-foreground gap-1"><XCircle className="w-3 h-3"/> Inactive</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <span className={`font-mono font-bold ${
                                account.balance === 0 ? 'text-muted-foreground' : 
                                (['asset', 'expense'].includes(account.type) ? 
                                  (account.balance >= 0 ? 'text-emerald-400' : 'text-destructive') : 
                                  (account.balance >= 0 ? 'text-emerald-400' : 'text-destructive')
                                )
                              }`}>
                                {formatCurrency(account.balance)}
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => handleOpenDialog(account)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px] bg-card border-white/10 glass-card">
          <DialogHeader>
            <DialogTitle className="text-white">{editingId ? 'Edit Account' : 'New Account'}</DialogTitle>
            <DialogDescription>
              Accounts map transactions to financial reports.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 py-4">
            <div className="grid grid-cols-4 gap-4">
              <div className="space-y-2 col-span-1">
                <Label htmlFor="code">Code *</Label>
                <Input 
                  id="code" 
                  value={formData.code} 
                  onChange={e => setFormData({...formData, code: e.target.value})} 
                  required 
                  className="bg-black/20 border-white/10 font-mono"
                  placeholder="e.g. 1000"
                />
              </div>
              <div className="space-y-2 col-span-3">
                <Label htmlFor="name">Account Name *</Label>
                <Input 
                  id="name" 
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})} 
                  required 
                  className="bg-black/20 border-white/10"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="type">Account Type *</Label>
              <Select 
                value={formData.type} 
                onValueChange={(v) => setFormData({...formData, type: v as AccountInputType})}
                disabled={!!editingId}
              >
                <SelectTrigger className="bg-black/20 border-white/10 capitalize">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent className="bg-popover border-white/10">
                  {types.map(t => (
                    <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {editingId && <p className="text-xs text-muted-foreground mt-1">Account type cannot be changed after creation.</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input 
                id="description" 
                value={formData.description} 
                onChange={e => setFormData({...formData, description: e.target.value})} 
                className="bg-black/20 border-white/10"
              />
            </div>

            {editingId && (
              <div className="space-y-2 pt-2 border-t border-white/5">
                <Label htmlFor="status">Status</Label>
                <Select 
                  value={formData.isActive ? "active" : "inactive"} 
                  onValueChange={(v) => setFormData({...formData, isActive: v === "active"})}
                >
                  <SelectTrigger className="bg-black/20 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-white/10">
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <DialogFooter className="pt-4 border-t border-white/10">
              <Button type="button" variant="ghost" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createAccount.isPending || updateAccount.isPending}>
                {(createAccount.isPending || updateAccount.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editingId ? 'Save Changes' : 'Create Account'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
