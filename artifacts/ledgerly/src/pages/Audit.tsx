import React from "react";
import { useListAuditLogs } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ShieldAlert, Loader2 } from "lucide-react";

export default function Audit() {
  const { data: logs, isLoading } = useListAuditLogs();

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShieldAlert className="w-8 h-8 text-destructive" />
            Audit Trail
          </h1>
          <p className="text-muted-foreground mt-1">Immutable security log of system actions</p>
        </div>
      </div>

      <Card className="glass-card shadow-xl border-destructive/20">
        <CardHeader className="border-b border-white/5 bg-destructive/5 pb-4">
          <CardTitle className="text-lg text-white">System Activity</CardTitle>
          <CardDescription>All critical actions are logged and cannot be deleted.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-hidden">
            <Table>
              <TableHeader className="bg-black/40">
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="text-white w-48">Timestamp</TableHead>
                  <TableHead className="text-white w-40">User</TableHead>
                  <TableHead className="text-white w-32">Action</TableHead>
                  <TableHead className="text-white">Entity</TableHead>
                  <TableHead className="text-white w-32 font-mono">IP Address</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="font-mono text-xs sm:text-sm">
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground font-sans">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                      Loading audit logs...
                    </TableCell>
                  </TableRow>
                ) : logs?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground font-sans">
                      No audit logs found.
                    </TableCell>
                  </TableRow>
                ) : (
                  logs?.map((log) => (
                    <TableRow key={log.id} className="border-white/5 hover:bg-white/5 transition-colors">
                      <TableCell className="text-muted-foreground">
                        {new Date(log.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-primary font-bold">
                        {log.userName}
                      </TableCell>
                      <TableCell>
                        <span className={`px-2 py-0.5 rounded border uppercase text-[10px] tracking-wider
                          ${log.action === 'CREATE' ? 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10' : 
                            log.action === 'UPDATE' ? 'border-cyan-500/30 text-cyan-400 bg-cyan-500/10' : 
                            log.action === 'DELETE' ? 'border-destructive/30 text-destructive bg-destructive/10' : 
                            'border-white/10 text-white bg-white/5'
                          }
                        `}>
                          {log.action}
                        </span>
                      </TableCell>
                      <TableCell className="text-white truncate max-w-[200px]" title={log.details || ''}>
                        <span className="text-muted-foreground uppercase">{log.entityType}</span>
                        {log.entityId && <span className="ml-1 text-primary">#{log.entityId}</span>}
                        {log.details && <span className="ml-2 text-muted-foreground font-sans italic">- {log.details}</span>}
                      </TableCell>
                      <TableCell className="text-muted-foreground opacity-60">
                        {log.ipAddress}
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
