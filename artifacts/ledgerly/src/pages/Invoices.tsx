import React, { useState } from "react";
import { 
  useListInvoices,
  useCreateInvoice,
  useDeleteInvoice,
  useSendInvoice,
  useMarkInvoicePaid,
  getListInvoicesQueryKey,
  useListCustomers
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
import { Plus, MoreHorizontal, FileText, Send, CheckCircle, Trash2, Loader2, Eye, PlusCircle, MinusCircle } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

export default function Invoices() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: invoices, isLoading } = useListInvoices({
    params: { status: statusFilter === "all" ? undefined : statusFilter }
  });
  
  const { data: customers } = useListCustomers();

  const createInvoice = useCreateInvoice();
  const deleteInvoice = useDeleteInvoice();
  const sendInvoice = useSendInvoice();
  const markPaid = useMarkInvoicePaid();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    customerId: "",
    invoiceDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
    notes: "",
    tax: 0,
    items: [{ description: "", quantity: 1, unitPrice: 0 }]
  });

  const STATUS_COLORS: Record<string, string> = {
    paid: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    draft: 'bg-white/5 text-muted-foreground border-white/10',
    sent: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    overdue: 'bg-red-500/10 text-red-400 border-red-500/20',
    cancelled: 'bg-white/5 text-muted-foreground border-white/10'
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createInvoice.mutate(
      { 
        data: {
          ...formData,
          customerId: parseInt(formData.customerId),
        } 
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey() });
          toast({ title: "Invoice created" });
          setIsDialogOpen(false);
          setFormData({
            customerId: "",
            invoiceDate: new Date().toISOString().split('T')[0],
            dueDate: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
            notes: "",
            tax: 0,
            items: [{ description: "", quantity: 1, unitPrice: 0 }]
          });
        }
      }
    );
  };

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { description: "", quantity: 1, unitPrice: 0 }]
    }));
  };

  const removeItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  const formatCurrency = (val: number | undefined) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val || 0);

  const calculateTotal = () => {
    const subtotal = formData.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    return subtotal + (subtotal * (formData.tax / 100));
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <FileText className="w-8 h-8 text-primary" />
            Invoices
          </h1>
          <p className="text-muted-foreground mt-1">Manage billing and accounts receivable</p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} className="shadow-[0_0_15px_rgba(79,70,229,0.3)]">
          <Plus className="w-4 h-4 mr-2" />
          Create Invoice
        </Button>
      </div>

      <Card className="glass-card shadow-xl">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-4">
            <div className="w-48">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="bg-black/20 border-white/10">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent className="bg-popover border-white/10">
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-white/10 overflow-hidden">
            <Table>
              <TableHeader className="bg-white/5">
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="text-white">Invoice Number</TableHead>
                  <TableHead className="text-white">Customer</TableHead>
                  <TableHead className="text-white">Date</TableHead>
                  <TableHead className="text-white">Due Date</TableHead>
                  <TableHead className="text-white">Status</TableHead>
                  <TableHead className="text-right text-white">Amount</TableHead>
                  <TableHead className="w-[80px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                      Loading invoices...
                    </TableCell>
                  </TableRow>
                ) : invoices?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      No invoices found.
                    </TableCell>
                  </TableRow>
                ) : (
                  invoices?.map((invoice) => (
                    <TableRow key={invoice.id} className="border-white/10 hover:bg-white/5 transition-colors group">
                      <TableCell className="font-mono text-primary font-medium">{invoice.invoiceNumber}</TableCell>
                      <TableCell className="font-medium text-white">{invoice.customerName}</TableCell>
                      <TableCell className="text-muted-foreground">{new Date(invoice.invoiceDate).toLocaleDateString()}</TableCell>
                      <TableCell className="text-muted-foreground">{new Date(invoice.dueDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`capitalize tracking-wide ${STATUS_COLORS[invoice.status]}`}>
                          {invoice.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-white">
                        {formatCurrency(invoice.grandTotal)}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-popover border-white/10">
                            <DropdownMenuItem className="cursor-pointer">
                              <Eye className="mr-2 h-4 w-4" /> View Details
                            </DropdownMenuItem>
                            {invoice.status === 'draft' && (
                              <DropdownMenuItem 
                                className="cursor-pointer text-cyan-400 focus:text-cyan-300"
                                onClick={() => sendInvoice.mutate({ id: invoice.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey() }) })}
                              >
                                <Send className="mr-2 h-4 w-4" /> Mark as Sent
                              </DropdownMenuItem>
                            )}
                            {(invoice.status === 'sent' || invoice.status === 'overdue') && (
                              <DropdownMenuItem 
                                className="cursor-pointer text-emerald-400 focus:text-emerald-300"
                                onClick={() => markPaid.mutate({ id: invoice.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey() }) })}
                              >
                                <CheckCircle className="mr-2 h-4 w-4" /> Mark as Paid
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator className="bg-white/10" />
                            <DropdownMenuItem 
                              className="cursor-pointer text-destructive focus:text-destructive"
                              onClick={() => {
                                if (confirm("Delete this invoice?")) {
                                  deleteInvoice.mutate({ id: invoice.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey() }) })
                                }
                              }}
                            >
                              <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
        <DialogContent className="sm:max-w-[700px] bg-card border-white/10 glass-card max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">Create Invoice</DialogTitle>
            <DialogDescription>Draft a new invoice for a customer.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-6 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label>Customer *</Label>
                <Select value={formData.customerId} onValueChange={(v) => setFormData({...formData, customerId: v})} required>
                  <SelectTrigger className="bg-black/20 border-white/10">
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-white/10">
                    {customers?.map(c => (
                      <SelectItem key={c.id} value={c.id.toString()}>{c.businessName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Invoice Date *</Label>
                <Input 
                  type="date" 
                  value={formData.invoiceDate} 
                  onChange={e => setFormData({...formData, invoiceDate: e.target.value})} 
                  required 
                  className="bg-black/20 border-white/10 font-mono"
                />
              </div>
              <div className="space-y-2">
                <Label>Due Date *</Label>
                <Input 
                  type="date" 
                  value={formData.dueDate} 
                  onChange={e => setFormData({...formData, dueDate: e.target.value})} 
                  required 
                  className="bg-black/20 border-white/10 font-mono"
                />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-white/5">
              <div className="flex justify-between items-center">
                <Label className="text-base text-white">Line Items</Label>
                <Button type="button" variant="outline" size="sm" onClick={addItem} className="border-white/10 hover:bg-white/5">
                  <PlusCircle className="w-4 h-4 mr-2" /> Add Item
                </Button>
              </div>
              
              <div className="space-y-3">
                {formData.items.map((item, index) => (
                  <div key={index} className="flex items-start gap-3 bg-black/20 p-3 rounded-lg border border-white/5">
                    <div className="flex-1 space-y-2">
                      <Input 
                        placeholder="Description" 
                        value={item.description}
                        onChange={e => updateItem(index, 'description', e.target.value)}
                        required
                        className="bg-transparent border-white/10"
                      />
                    </div>
                    <div className="w-24 space-y-2">
                      <Input 
                        type="number" 
                        min="1"
                        placeholder="Qty" 
                        value={item.quantity}
                        onChange={e => updateItem(index, 'quantity', Number(e.target.value))}
                        required
                        className="bg-transparent border-white/10 font-mono"
                      />
                    </div>
                    <div className="w-32 space-y-2">
                      <Input 
                        type="number" 
                        min="0"
                        step="0.01"
                        placeholder="Price" 
                        value={item.unitPrice}
                        onChange={e => updateItem(index, 'unitPrice', Number(e.target.value))}
                        required
                        className="bg-transparent border-white/10 font-mono"
                      />
                    </div>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => removeItem(index)}
                      disabled={formData.items.length === 1}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <MinusCircle className="w-5 h-5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-white/5">
              <div className="w-64 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-mono text-white">{formatCurrency(formData.items.reduce((s, i) => s + (i.quantity * i.unitPrice), 0))}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Tax (%)</span>
                  <Input 
                    type="number" 
                    min="0" 
                    max="100" 
                    value={formData.tax} 
                    onChange={e => setFormData({...formData, tax: Number(e.target.value)})}
                    className="w-20 h-8 text-right font-mono bg-black/20 border-white/10"
                  />
                </div>
                <div className="flex justify-between text-base font-bold pt-3 border-t border-white/10">
                  <span className="text-white">Total</span>
                  <span className="font-mono text-primary">{formatCurrency(calculateTotal())}</span>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createInvoice.isPending}>
                {createInvoice.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Create Draft Invoice
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
