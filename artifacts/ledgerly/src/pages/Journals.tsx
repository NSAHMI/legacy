import React, { useState } from "react";
import { 
  useListJournalEntries,
  useCreateJournalEntry,
  useReverseJournalEntry,
  getListJournalEntriesQueryKey,
  useListAccounts
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, BookOpen, Undo2, Loader2, PlusCircle, MinusCircle, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Journals() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: entries, isLoading } = useListJournalEntries();
  const { data: accounts } = useListAccounts();

  const createEntry = useCreateJournalEntry();
  const reverseEntry = useReverseJournalEntry();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    description: "",
    reference: "",
    lines: [
      { accountId: "", debit: 0, credit: 0 },
      { accountId: "", debit: 0, credit: 0 }
    ]
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (totalDebit !== totalCredit) {
      toast({ title: "Journal not balanced", description: "Debits must equal credits", variant: "destructive" });
      return;
    }

    createEntry.mutate(
      { 
        data: {
          ...formData,
          lines: formData.lines.map(l => ({
            ...l,
            accountId: parseInt(l.accountId)
          }))
        } 
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListJournalEntriesQueryKey() });
          toast({ title: "Journal entry created" });
          setIsDialogOpen(false);
          setFormData({
            date: new Date().toISOString().split('T')[0],
            description: "",
            reference: "",
            lines: [{ accountId: "", debit: 0, credit: 0 }, { accountId: "", debit: 0, credit: 0 }]
          });
        }
      }
    );
  };

  const addLine = () => {
    setFormData(prev => ({
      ...prev,
      lines: [...prev.lines, { accountId: "", debit: 0, credit: 0 }]
    }));
  };

  const removeLine = (index: number) => {
    setFormData(prev => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index)
    }));
  };

  const updateLine = (index: number, field: string, value: any) => {
    const newLines = [...formData.lines];
    // If setting debit, clear credit and vice versa to enforce one per line conceptually
    if (field === 'debit' && value > 0) newLines[index].credit = 0;
    if (field === 'credit' && value > 0) newLines[index].debit = 0;
    
    newLines[index] = { ...newLines[index], [field]: value };
    setFormData({ ...formData, lines: newLines });
  };

  const formatCurrency = (val: number | undefined) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val || 0);

  const totalDebit = formData.lines.reduce((s, l) => s + Number(l.debit || 0), 0);
  const totalCredit = formData.lines.reduce((s, l) => s + Number(l.credit || 0), 0);
  const isBalanced = totalDebit === totalCredit && totalDebit > 0;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <BookOpen className="w-8 h-8 text-primary" />
            Journal Entries
          </h1>
          <p className="text-muted-foreground mt-1">Manual accounting entries and adjustments</p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} className="shadow-[0_0_15px_rgba(79,70,229,0.3)]">
          <Plus className="w-4 h-4 mr-2" />
          New Entry
        </Button>
      </div>

      <Card className="glass-card shadow-xl">
        <CardContent className="p-0">
          <div className="overflow-hidden">
            <Table>
              <TableHeader className="bg-white/5">
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="text-white w-32">Journal No.</TableHead>
                  <TableHead className="text-white">Date</TableHead>
                  <TableHead className="text-white">Description</TableHead>
                  <TableHead className="text-right text-white">Amount</TableHead>
                  <TableHead className="text-center text-white">Status</TableHead>
                  <TableHead className="w-[100px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                      Loading journals...
                    </TableCell>
                  </TableRow>
                ) : entries?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      No journal entries found.
                    </TableCell>
                  </TableRow>
                ) : (
                  entries?.map((entry) => (
                    <TableRow key={entry.id} className={`border-white/10 hover:bg-white/5 transition-colors group ${entry.isReversed ? 'opacity-50' : ''}`}>
                      <TableCell className="font-mono text-primary font-medium">{entry.journalNumber}</TableCell>
                      <TableCell className="text-muted-foreground font-mono text-sm">{new Date(entry.date).toLocaleDateString()}</TableCell>
                      <TableCell className="text-white font-medium">
                        {entry.description}
                        {entry.reference && <span className="ml-2 text-xs text-muted-foreground font-mono bg-white/5 px-2 py-0.5 rounded">REF: {entry.reference}</span>}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-white">
                        {formatCurrency(entry.totalDebit)}
                      </TableCell>
                      <TableCell className="text-center">
                        {entry.isReversed ? (
                          <Badge variant="outline" className="border-amber-500/50 text-amber-400 uppercase tracking-wide">Reversed</Badge>
                        ) : entry.reversalOfId ? (
                          <Badge variant="outline" className="border-primary/50 text-primary uppercase tracking-wide">Reversal</Badge>
                        ) : (
                          <Badge variant="outline" className="border-emerald-500/50 text-emerald-400 uppercase tracking-wide">Posted</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {!entry.isReversed && !entry.reversalOfId && (
                           <Button 
                            variant="ghost" 
                            size="sm" 
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-amber-400 hover:text-amber-300 hover:bg-amber-400/10"
                            onClick={() => {
                              if(confirm('Are you sure you want to reverse this journal entry?')) {
                                reverseEntry.mutate({ id: entry.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListJournalEntriesQueryKey() }) })
                              }
                            }}
                          >
                            <Undo2 className="w-4 h-4 mr-1" /> Reverse
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[800px] bg-card border-white/10 glass-card">
          <DialogHeader>
            <DialogTitle className="text-white">Create Journal Entry</DialogTitle>
            <DialogDescription>Debits must equal credits to post.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-6 py-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input 
                  type="date" 
                  value={formData.date} 
                  onChange={e => setFormData({...formData, date: e.target.value})} 
                  required 
                  className="bg-black/20 border-white/10 font-mono"
                />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Description *</Label>
                <Input 
                  value={formData.description} 
                  onChange={e => setFormData({...formData, description: e.target.value})} 
                  required 
                  placeholder="e.g. Depreciation for Jan 2024"
                  className="bg-black/20 border-white/10"
                />
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex justify-between items-center pb-2 border-b border-white/10">
                <Label className="text-base text-white">Ledger Lines</Label>
                <Button type="button" variant="ghost" size="sm" onClick={addLine} className="text-primary hover:text-primary/80 hover:bg-primary/10">
                  <PlusCircle className="w-4 h-4 mr-2" /> Add Line
                </Button>
              </div>
              
              <div className="space-y-2">
                <div className="flex gap-3 px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <div className="flex-1">Account</div>
                  <div className="w-32 text-right">Debit</div>
                  <div className="w-32 text-right">Credit</div>
                  <div className="w-8"></div>
                </div>
                
                {formData.lines.map((line, index) => (
                  <div key={index} className="flex items-center gap-3 bg-black/20 p-2 rounded-lg border border-white/5">
                    <div className="flex-1">
                      <Select value={line.accountId} onValueChange={(v) => updateLine(index, 'accountId', v)} required>
                        <SelectTrigger className="bg-transparent border-white/10 font-mono text-sm h-9">
                          <SelectValue placeholder="Select Account" />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border-white/10">
                          {accounts?.map(a => (
                            <SelectItem key={a.id} value={a.id.toString()} className="font-mono">
                              {a.code} - {a.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-32">
                      <Input 
                        type="number" 
                        min="0"
                        step="0.01"
                        value={line.debit || ''}
                        onChange={e => updateLine(index, 'debit', Number(e.target.value))}
                        className="bg-transparent border-white/10 font-mono text-right h-9"
                        placeholder="0.00"
                      />
                    </div>
                    <div className="w-32">
                      <Input 
                        type="number" 
                        min="0"
                        step="0.01"
                        value={line.credit || ''}
                        onChange={e => updateLine(index, 'credit', Number(e.target.value))}
                        className="bg-transparent border-white/10 font-mono text-right h-9"
                        placeholder="0.00"
                      />
                    </div>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => removeLine(index)}
                      disabled={formData.lines.length <= 2}
                      className="text-muted-foreground hover:text-destructive h-8 w-8 shrink-0"
                    >
                      <MinusCircle className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-black/30 p-4 rounded-lg border border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isBalanced ? (
                  <Badge variant="outline" className="border-emerald-500/50 text-emerald-400 bg-emerald-500/10">Balanced</Badge>
                ) : (
                  <Badge variant="outline" className="border-destructive/50 text-destructive bg-destructive/10"><AlertCircle className="w-3 h-3 mr-1"/> Out of Balance</Badge>
                )}
              </div>
              <div className="flex gap-8 text-right font-mono font-bold">
                <div>
                  <div className="text-xs text-muted-foreground font-sans uppercase tracking-wider mb-1">Total Debit</div>
                  <div className={totalDebit === totalCredit ? 'text-white' : 'text-amber-400'}>{formatCurrency(totalDebit)}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground font-sans uppercase tracking-wider mb-1">Total Credit</div>
                  <div className={totalDebit === totalCredit ? 'text-white' : 'text-amber-400'}>{formatCurrency(totalCredit)}</div>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="ghost" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createEntry.isPending || !isBalanced}>
                {createEntry.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Post Journal
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
