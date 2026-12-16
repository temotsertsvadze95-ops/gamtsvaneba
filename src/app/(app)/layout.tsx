import { Suspense } from "react";
import { UserProvider } from "@/components/user-provider";
import { AppShell } from "@/components/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { demoModeEnabled } from "@/lib/demo";

function ShellFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 p-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <UserProvider initialDemoMode={demoModeEnabled()}>
        <AppShell>{children}</AppShell>
      </UserProvider>
    </Suspense>
  );
}
