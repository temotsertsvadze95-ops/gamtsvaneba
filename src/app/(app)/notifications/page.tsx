"use client";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { Empty, ErrorBox, LoadingList, PageHeader } from "@/components/common";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/fetcher";
import { fmtAgo } from "@/lib/format";
import type { NotificationDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function NotificationsPage() {
  const { refresh } = useUser();
  const { data, error, reload } = useApi<{ notifications: NotificationDTO[]; unread: number }>("/api/notifications");

  async function markRead(ids?: string[]) {
    await api("/api/notifications/read", { json: { ids } }).catch(() => {});
    reload();
    refresh();
  }

  return (
    <>
      <PageHeader
        title="შეტყობინებები"
        actions={data && data.unread > 0 && <Button variant="outline" onClick={() => markRead()}><CheckCheck /> ყველას წაკითხულად მონიშვნა</Button>}
      />
      {error && <ErrorBox message={error} />}
      {!data ? <LoadingList /> : !data.notifications.length ? <Empty icon={Bell} title="შეტყობინებები არ არის">
          ახალი დავალება ან ცვლილება აქ გამოჩნდება. <Link href="/my-tasks" className="font-semibold text-foreground underline underline-offset-4">ჩემი დავალებები</Link>
        </Empty> : (
        <div className="divide-y overflow-hidden surface">
          {data.notifications.map((n) => {
            const body = (
              <div className={cn("flex gap-3 p-4", !n.read && "bg-accent/40")}>
                <span className={cn("mt-1 size-2.5 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-lime ring-2 ring-lime/30")} />
                <div className="min-w-0 flex-1">
                  <p className={cn("text-sm", !n.read && "font-medium")}>{n.title}</p>
                  {n.body && <p className="truncate text-sm text-muted-foreground">{n.body}</p>}
                  <p className="mt-0.5 text-[13px] text-muted-foreground">{fmtAgo(n.createdAt)}</p>
                </div>
              </div>
            );
            return n.link ? (
              <Link key={n._id} href={n.link} onClick={() => !n.read && markRead([n._id])} className="block hover:bg-accent/30">{body}</Link>
            ) : (
              <button key={n._id} type="button" onClick={() => !n.read && markRead([n._id])} className="block w-full text-left hover:bg-accent/30">{body}</button>
            );
          })}
        </div>
      )}
    </>
  );
}
