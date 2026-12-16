"use client";
import { useState } from "react";
import { Copy, Mail, Trash2, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { Empty, ErrorBox, Field, LoadingList, PageHeader, Spinner } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { api } from "@/lib/fetcher";
import { ROLES, ROLE_LABELS, type Role } from "@/lib/constants";
import { fmtDate } from "@/lib/format";
import type { InviteDTO, UserDTO } from "@/lib/types";

function inviteLink(token: string) {
  return `${window.location.origin}/signup?invite=${token}`;
}
async function copy(text: string) {
  await navigator.clipboard.writeText(text);
  toast.success("ბმული დაკოპირდა");
}

export default function UsersPage() {
  const { user: me } = useUser();
  const users = useApi<{ users: UserDTO[] }>("/api/users");
  const invites = useApi<{ invites: InviteDTO[] }>("/api/invites");
  const managers = (users.data?.users ?? []).filter((u) => u.role === "manager" && u.active);

  async function update(u: UserDTO, patch: Partial<Pick<UserDTO, "role" | "active" | "managerId">>) {
    try {
      await api(`/api/users/${u._id}`, { method: "PATCH", json: patch });
      toast.success("განახლდა");
      users.reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  async function revoke(i: InviteDTO) {
    await api(`/api/invites/${i._id}`, { method: "DELETE" }).catch((e) => toast.error(e.message));
    invites.reload();
  }

  return (
    <>
      <PageHeader title="მომხმარებლები" description="როლები, გუნდები და მოწვევები" actions={<InviteDialog managers={managers} onCreated={invites.reload} />} />
      {invites.data && invites.data.invites.length > 0 && (
        <Card className="mb-4">
          <CardHeader><CardTitle className="text-base">მოლოდინში მყოფი მოწვევები</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {invites.data.invites.map((i) => (
              <div key={i._id} className="flex flex-wrap items-center gap-2 rounded-lg border p-2 text-sm">
                <Mail className="size-4 text-muted-foreground" />
                <span className="font-medium">{i.email}</span>
                <Badge variant="secondary">{ROLE_LABELS[i.role]}</Badge>
                <span className="text-xs text-muted-foreground">ვადა: {fmtDate(i.expiresAt)}</span>
                <div className="ml-auto flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => copy(inviteLink(i.token))}><Copy /> ბმული</Button>
                  <Button size="icon" variant="ghost" onClick={() => revoke(i)} aria-label="მოწვევის გაუქმება"><Trash2 /></Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      {users.error && <ErrorBox message={users.error} />}
      {!users.data ? <LoadingList /> : !users.data.users.length ? <Empty icon={Users} title="მომხმარებლები არ არის" /> : (
        <>
          {/* phones: one card per user */}
          <div className="space-y-2 md:hidden">
            {users.data.users.map((u) => {
              const self = u._id === me?._id;
              return (
                <div key={u._id} className={`space-y-2 rounded-xl border bg-card p-3 ${u.active ? "" : "opacity-60"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium">{u.name}{self && " (თქვენ)"}</p>
                      <p className="truncate text-xs text-muted-foreground">{u.email}{u.phone ? ` · ${u.phone}` : ""}</p>
                    </div>
                    <Button size="sm" variant={u.active ? "outline" : "secondary"} disabled={self} onClick={() => update(u, { active: !u.active })}>
                      {u.active ? "აქტიური" : "დეაქტივირებული"}
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <NativeSelect value={u.role} disabled={self} onChange={(e) => update(u, { role: e.target.value as Role })}>
                      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                    </NativeSelect>
                    {u.role === "employee" ? (
                      <NativeSelect value={u.managerId ?? ""} onChange={(e) => update(u, { managerId: e.target.value || null })}>
                        <option value="">— მენეჯერი —</option>
                        {managers.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                      </NativeSelect>
                    ) : <span />}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="hidden rounded-xl border bg-card md:block">
          <Table>
            <TableHeader>
              <TableRow><TableHead>სახელი</TableHead><TableHead>როლი</TableHead><TableHead>მენეჯერი</TableHead><TableHead>სტატუსი</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {users.data.users.map((u) => {
                const self = u._id === me?._id;
                return (
                  <TableRow key={u._id} className={u.active ? "" : "opacity-60"}>
                    <TableCell>
                      <div className="font-medium">{u.name}{self && " (თქვენ)"}</div>
                      <div className="text-xs text-muted-foreground">{u.email}{u.phone ? ` · ${u.phone}` : ""}</div>
                    </TableCell>
                    <TableCell className="min-w-40">
                      <NativeSelect value={u.role} disabled={self} onChange={(e) => update(u, { role: e.target.value as Role })}>
                        {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                      </NativeSelect>
                    </TableCell>
                    <TableCell className="min-w-44">
                      {u.role === "employee" ? (
                        <NativeSelect value={u.managerId ?? ""} onChange={(e) => update(u, { managerId: e.target.value || null })}>
                          <option value="">— არ არის —</option>
                          {managers.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                        </NativeSelect>
                      ) : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell>
                      <Button size="sm" variant={u.active ? "outline" : "secondary"} disabled={self} onClick={() => update(u, { active: !u.active })}>
                        {u.active ? "აქტიური" : "დეაქტივირებული"}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          </div>
        </>
      )}
      <p className="mt-3 text-xs text-muted-foreground">თანამშრომელი ხედავს მხოლოდ საკუთარ დავალებებს; მენეჯერი — მისთვის მინიჭებულ ტერიტორიებს და თავის გუნდს.</p>
    </>
  );
}

function InviteDialog({ managers, onCreated }: { managers: UserDTO[]; onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [f, setF] = useState({ email: "", name: "", role: "employee" as Role, managerId: "" });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { invite } = await api<{ invite: InviteDTO }>("/api/invites", { json: { ...f, managerId: f.managerId || null } });
      setLink(inviteLink(invite.token));
      onCreated();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setLink(null); setF({ email: "", name: "", role: "employee", managerId: "" }); } }}>
      <DialogTrigger asChild><Button><UserPlus /> მოწვევა</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>მომხმარებლის მოწვევა</DialogTitle>
          <DialogDescription>შეიქმნება 7 დღიანი რეგისტრაციის ბმული — გაუგზავნეთ თანამშრომელს.</DialogDescription>
        </DialogHeader>
        {link ? (
          <div className="space-y-3">
            <Input readOnly value={link} onFocus={(e) => e.target.select()} />
            <Button className="w-full" onClick={() => copy(link)}><Copy /> ბმულის კოპირება</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="grid gap-3">
            <Field label="ელ-ფოსტა"><Input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="სახელი (არასავალდებულო)"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="როლი">
              <NativeSelect value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </NativeSelect>
            </Field>
            {f.role === "employee" && (
              <Field label="მენეჯერი">
                <NativeSelect value={f.managerId} onChange={(e) => setF({ ...f, managerId: e.target.value })}>
                  <option value="">— არ არის —</option>
                  {managers.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                </NativeSelect>
              </Field>
            )}
            <DialogFooter><Button type="submit" disabled={busy}>{busy && <Spinner />} ბმულის შექმნა</Button></DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
