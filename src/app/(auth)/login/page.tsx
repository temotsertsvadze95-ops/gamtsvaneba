"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field, Spinner } from "@/components/common";
import { ClipboardList, ShieldCheck, Users } from "lucide-react";
import { api, HttpError } from "@/lib/fetcher";
import { useConfirm } from "@/components/confirm";
import { GoogleButton } from "@/components/google-button";

function LoginForm() {
  const [ask, confirmDialog] = useConfirm();
  const sp = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [demoMode, setDemoMode] = useState(false);
  const [demoBusy, setDemoBusy] = useState<string | null>(null);
  const [google, setGoogle] = useState(false);

  // the Google callback sends failures back here as ?error=
  const error = sp.get("error");
  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  useEffect(() => {
    // /api/health answers 503 with a list of problems when the deployment is misconfigured
    fetch("/api/health")
      .then((r) => r.json())
      .then((h: { needsSetup?: boolean; problems?: string[]; demoMode?: boolean; google?: boolean }) => {
        setNeedsSetup(!!h.needsSetup && !h.demoMode);
        setProblems(h.problems ?? []);
        setDemoMode(!!h.demoMode);
        setGoogle(!!h.google);
      })
      .catch(() => {});
  }, []);

  async function demoLogin(role: "admin" | "manager" | "employee", replaceExisting = false) {
    setDemoBusy(role);
    try {
      const d = await api<{ redirect: string }>("/api/demo/login", { json: { role, replaceExisting } });
      window.location.assign(d.redirect); // full reload: fresh session state
    } catch (err) {
      setDemoBusy(null);
      // 409 = the database holds other (non-demo) data: offer to replace it
      if (err instanceof HttpError && err.status === 409 && !replaceExisting) {
        const ok = await ask({
          title: "ჩავტვირთოთ დემო მონაცემები?",
          description: "ბაზაში უკვე არის სხვა მონაცემები (მაგ. ადრე შექმნილი ანგარიში). არსებული მომხმარებლები, ტერიტორიები, მცენარეები და დავალებები წაიშლება.",
          confirmLabel: "ჩატვირთვა",
        });
        if (ok) return demoLogin(role, true);
        return;
      }
      toast.error((err as Error).message);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/auth/login", { json: { email, password } });
      const next = sp.get("next");
      window.location.href = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Card className="notch [--notch-r:22px] [--notch-y:3.25rem]">
      {confirmDialog}
      <CardHeader>
        <CardTitle className="text-xl">შესვლა</CardTitle>
        <CardDescription>შეიყვანეთ თქვენი ელ-ფოსტა და პაროლი</CardDescription>
      </CardHeader>
      <CardContent>
        {problems.length > 0 && (
          <div className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-200">
            <p className="font-medium">სერვერი არასრულადაა კონფიგურირებული:</p>
            <ul className="mt-1 list-disc pl-5 text-xs">
              {problems.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </div>
        )}
        {demoMode && (
          <div className="mb-5 border-b border-hairline/60 pb-5">
            <p className="text-sm font-bold">სწრაფი შესვლა (დემო)</p>
            <p className="mb-3 text-xs text-muted-foreground">
              {demoBusy ? "დემო მონაცემები იტვირთება… პირველ ჯერზე რამდენიმე წამი სჭირდება." : "აირჩიეთ როლი — პაროლი არ არის საჭირო."}
            </p>
            <div className="grid gap-2">
              {([
                ["admin", "ადმინისტრატორი", ShieldCheck],
                ["manager", "მენეჯერი", Users],
                ["employee", "თანამშრომელი (ველზე)", ClipboardList],
              ] as const).map(([role, label, Icon]) => (
                <Button key={role} type="button" variant="outline" disabled={!!demoBusy} onClick={() => demoLogin(role)} className="justify-start">
                  {demoBusy === role ? <Spinner /> : <Icon />} {label}
                </Button>
              ))}
            </div>
          </div>
        )}
        {needsSetup && (
          <div className="mb-4 rounded-lg bg-amber-400/10 p-3 text-sm text-amber-200">
            სისტემაში ჯერ არცერთი მომხმარებელი არ არის.{" "}
            <Link href="/signup" className="font-medium underline">
              შექმენით ადმინისტრატორის ანგარიში
            </Link>
          </div>
        )}
        {google && <GoogleButton href={`/api/auth/google?next=${encodeURIComponent(sp.get("next") ?? "/")}`} label="Google-ით შესვლა" />}
        <form onSubmit={submit} className="space-y-4">
          <Field label="ელ-ფოსტა">
            <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="პაროლი">
            <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Button type="submit" className="w-full" size="lg" disabled={busy}>
            {busy && <Spinner />} შესვლა
          </Button>
        </form>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          ანგარიში არ გაქვთ?{" "}
          <Link href="/signup" className="font-medium text-foreground underline">რეგისტრაცია</Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Card className="h-80" />}>
      <LoginForm />
    </Suspense>
  );
}
