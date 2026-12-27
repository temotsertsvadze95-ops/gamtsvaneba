"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronRight, LogOut, RotateCcw } from "lucide-react";
import { useConfirm } from "@/components/confirm";
import { moreNav } from "@/components/app-shell";
import { toast } from "sonner";
import { useUser } from "@/components/user-provider";
import { Field, PageHeader, Spinner } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/fetcher";
import { ROLE_LABELS } from "@/lib/constants";

export default function ProfilePage() {
  const { user, logout, demoMode } = useUser();
  const [ask, confirmDialog] = useConfirm();
  const [resetting, setResetting] = useState(false);

  async function resetDemo() {
    if (!(await ask({ title: "ჩავტვირთოთ დემო მონაცემები თავიდან?", description: "ყველა მონაცემი წაიშლება და დემო მონაცემები თავიდან ჩაიტვირთება.", confirmLabel: "ჩატვირთვა" }))) return;
    setResetting(true);
    try {
      await api("/api/demo/reset", { method: "POST" });
      toast.success("დემო მონაცემები განახლდა");
      window.location.assign("/dashboard");
    } catch (e) {
      toast.error((e as Error).message);
      setResetting(false);
    }
  }
  const [f, setF] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [busy, setBusy] = useState(false);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (f.newPassword !== f.confirm) return toast.error("პაროლები არ ემთხვევა");
    setBusy(true);
    try {
      await api("/api/auth/change-password", { json: { currentPassword: f.currentPassword, newPassword: f.newPassword } });
      toast.success("პაროლი შეიცვალა");
      setF({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {confirmDialog}
      <PageHeader title="პროფილი" />
      <div className="grid gap-4 md:grid-cols-2">
        {/* phones: sections that don't fit the bottom bar */}
        {user && moreNav(user.role).length > 0 && (
          <Card className="md:hidden">
            <CardHeader><CardTitle>განყოფილებები</CardTitle></CardHeader>
            <CardContent className="-mx-2 -mt-2">
              {moreNav(user.role).map((n) => (
                <Link key={n.href} href={n.href} className="flex min-h-12 items-center gap-3 rounded-2xl px-2 font-medium hover:bg-white/[0.06]">
                  <span className="flex size-9 items-center justify-center rounded-full bg-white/10"><n.icon className="size-[18px]" /></span>
                  <span className="flex-1">{n.label}</span>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader><CardTitle>ანგარიში</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><span className="text-muted-foreground">სახელი:</span> {user?.name}</p>
            <p><span className="text-muted-foreground">ელ-ფოსტა:</span> {user?.email}</p>
            <p><span className="text-muted-foreground">როლი:</span> {user ? ROLE_LABELS[user.role] : ""}</p>
            {user?.phone && <p><span className="text-muted-foreground">ტელეფონი:</span> {user.phone}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" onClick={logout}><LogOut /> გასვლა</Button>
              {demoMode && user?.role === "admin" && (
                <Button variant="outline" onClick={resetDemo} disabled={resetting}>{resetting ? <Spinner /> : <RotateCcw />} დემო მონაცემების თავიდან ჩატვირთვა</Button>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>პაროლის შეცვლა</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={changePassword} className="space-y-3">
              <Field label="მიმდინარე პაროლი"><Input type="password" required value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} autoComplete="current-password" /></Field>
              <Field label="ახალი პაროლი"><Input type="password" required minLength={8} value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} autoComplete="new-password" /></Field>
              <Field label="გაიმეორეთ"><Input type="password" required minLength={8} value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} autoComplete="new-password" /></Field>
              <Button type="submit" disabled={busy}>{busy && <Spinner />} შეცვლა</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
