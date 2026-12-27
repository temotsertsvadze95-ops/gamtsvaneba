"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ErrorBox, Field, Spinner } from "@/components/common";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/fetcher";
import { GoogleButton } from "@/components/google-button";

type Mode = { kind: "loading" } | { kind: "setup" } | { kind: "open" } | { kind: "invite"; email: string; roleLabel: string; name: string } | { kind: "closed"; message: string };

function SignupForm() {
  const sp = useSearchParams();
  const token = sp.get("invite");
  const error = sp.get("error"); // set by the Google callback on failure
  const [google, setGoogle] = useState(false);
  const [mode, setMode] = useState<Mode>({ kind: "loading" });
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  useEffect(() => {
    (async () => {
      try {
        api<{ google: boolean }>("/api/auth/setup-status").then((s) => setGoogle(s.google), () => {});
        if (token) {
          const inv = await api<{ email: string; roleLabel: string; name: string }>(`/api/auth/invite?token=${encodeURIComponent(token)}`);
          setForm((f) => ({ ...f, email: inv.email, name: inv.name }));
          setMode({ kind: "invite", ...inv });
          return;
        }
        const s = await api<{ needsSetup: boolean }>("/api/auth/setup-status");
        setMode(s.needsSetup ? { kind: "setup" } : { kind: "open" });
      } catch (e) {
        setMode({ kind: "closed", message: (e as Error).message });
      }
    })();
  }, [token]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirm) return toast.error("პაროლები არ ემთხვევა");
    setBusy(true);
    try {
      await api("/api/auth/signup", {
        json: { name: form.name, email: form.email, phone: form.phone || undefined, password: form.password, inviteToken: token ?? undefined },
      });
      window.location.href = "/dashboard";
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  if (mode.kind === "loading") return <Skeleton className="h-96 w-full rounded-xl" />;
  if (mode.kind === "closed")
    return (
      <Card>
        <CardContent className="space-y-4">
          <ErrorBox message={mode.message} />
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">შესვლა</Link>
          </Button>
        </CardContent>
      </Card>
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{mode.kind === "setup" ? "ორგანიზაციის დაყენება" : "რეგისტრაცია"}</CardTitle>
        <CardDescription>
          {mode.kind === "setup"
            ? "პირველი ანგარიში იქნება სისტემის ადმინისტრატორი."
            : mode.kind === "open"
              ? "ახალი ანგარიში იქმნება თანამშრომლის როლით; როლს ადმინისტრატორი შეცვლის."
              : `თქვენ მოგიწვიეს როლით: ${mode.roleLabel}`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {google && <GoogleButton href={`/api/auth/google${token ? `?invite=${encodeURIComponent(token)}` : ""}`} label="Google-ით რეგისტრაცია" />}
        <form onSubmit={submit} className="space-y-4">
          <Field label="სახელი და გვარი">
            <Input required minLength={2} value={form.name} onChange={set("name")} autoComplete="name" />
          </Field>
          <Field label="ელ-ფოსტა">
            <Input type="email" required value={form.email} onChange={set("email")} readOnly={mode.kind === "invite"} autoComplete="email" />
          </Field>
          <Field label="ტელეფონი (არასავალდებულო)">
            <Input type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" />
          </Field>
          <Field label="პაროლი" hint="მინიმუმ 8 სიმბოლო">
            <Input type="password" required minLength={8} value={form.password} onChange={set("password")} autoComplete="new-password" />
          </Field>
          <Field label="გაიმეორეთ პაროლი">
            <Input type="password" required minLength={8} value={form.confirm} onChange={set("confirm")} autoComplete="new-password" />
          </Field>
          <Button type="submit" className="w-full" size="lg" disabled={busy}>
            {busy && <Spinner />} რეგისტრაცია
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          უკვე გაქვთ ანგარიში? <Link href="/login" className="text-primary underline">შესვლა</Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <SignupForm />
    </Suspense>
  );
}
