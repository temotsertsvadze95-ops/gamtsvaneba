"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field, Spinner } from "@/components/common";
import { api } from "@/lib/fetcher";

function LoginForm() {
  const sp = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);

  useEffect(() => {
    // /api/health answers 503 with a list of problems when the deployment is misconfigured
    fetch("/api/health")
      .then((r) => r.json())
      .then((h: { needsSetup?: boolean; problems?: string[] }) => {
        setNeedsSetup(!!h.needsSetup);
        setProblems(h.problems ?? []);
      })
      .catch(() => {});
  }, []);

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
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">შესვლა</CardTitle>
        <CardDescription>შეიყვანეთ თქვენი ელ-ფოსტა და პაროლი</CardDescription>
      </CardHeader>
      <CardContent>
        {problems.length > 0 && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-900">
            <p className="font-medium">სერვერი არასრულადაა კონფიგურირებული:</p>
            <ul className="mt-1 list-disc pl-5 text-xs">
              {problems.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </div>
        )}
        {needsSetup && (
          <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            სისტემაში ჯერ არცერთი მომხმარებელი არ არის.{" "}
            <Link href="/signup" className="font-medium underline">
              შექმენით ადმინისტრატორის ანგარიში
            </Link>
          </div>
        )}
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
          ანგარიში არ გაქვთ? მოითხოვეთ მოწვევა ადმინისტრატორისგან.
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
