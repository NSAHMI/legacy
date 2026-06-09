import React from "react";
import { 
  useListNotifications,
  useMarkNotificationRead,
  getListNotificationsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell, FileText, CreditCard, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Notifications() {
  const queryClient = useQueryClient();
  const { data: notifications, isLoading } = useListNotifications();
  const markRead = useMarkNotificationRead();

  const handleMarkRead = (id: number) => {
    markRead.mutate(
      { id },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() }) }
    );
  };

  const handleMarkAllRead = () => {
    const unread = notifications?.filter(n => !n.isRead) || [];
    unread.forEach(n => handleMarkRead(n.id));
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'invoice_reminder': return <FileText className="w-5 h-5 text-cyan-400" />;
      case 'payment_reminder': return <CreditCard className="w-5 h-5 text-emerald-400" />;
      case 'system_alert': return <AlertTriangle className="w-5 h-5 text-destructive" />;
      case 'report_ready': return <CheckCircle2 className="w-5 h-5 text-primary" />;
      default: return <Bell className="w-5 h-5 text-white" />;
    }
  };

  const unreadCount = notifications?.filter(n => !n.isRead).length || 0;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
      <div className="flex justify-between items-end border-b border-white/10 pb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <Bell className="w-8 h-8 text-primary" />
            System Notifications
          </h1>
          <p className="text-muted-foreground mt-1">Alerts, reminders, and system events</p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={handleMarkAllRead} className="border-white/10 bg-white/5 hover:bg-white/10">
            Mark all read
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading notifications...</div>
        ) : notifications?.length === 0 ? (
          <div className="text-center py-12 glass-card rounded-xl border border-white/5">
            <Bell className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-white font-medium">All caught up</p>
            <p className="text-sm text-muted-foreground">No new notifications in the system.</p>
          </div>
        ) : (
          notifications?.map(notif => (
            <Card key={notif.id} className={`glass-card transition-all duration-300 ${notif.isRead ? 'opacity-60 bg-black/40 shadow-none' : 'border-primary/30 shadow-[0_0_15px_rgba(79,70,229,0.1)]'}`}>
              <CardContent className="p-4 flex gap-4 items-start">
                <div className={`p-3 rounded-full shrink-0 ${notif.isRead ? 'bg-white/5' : 'bg-white/10'}`}>
                  {getIcon(notif.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-4">
                    <h3 className={`font-medium ${notif.isRead ? 'text-muted-foreground' : 'text-white'}`}>{notif.title}</h3>
                    <span className="text-xs text-muted-foreground font-mono whitespace-nowrap">
                      {new Date(notif.createdAt).toLocaleDateString()} {new Date(notif.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{notif.message}</p>
                  
                  {notif.referenceId && (
                    <div className="mt-2 inline-block bg-black/30 border border-white/10 rounded px-2 py-1 text-xs font-mono text-muted-foreground uppercase">
                      REF: {notif.referenceType} #{notif.referenceId}
                    </div>
                  )}
                </div>
                {!notif.isRead && (
                  <Button variant="ghost" size="sm" onClick={() => handleMarkRead(notif.id)} className="shrink-0 text-primary hover:text-primary hover:bg-primary/10">
                    Mark Read
                  </Button>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
