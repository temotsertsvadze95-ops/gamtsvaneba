import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-5xl font-semibold text-primary">404</p>
      <p className="text-muted-foreground">გვერდი ვერ მოიძებნა</p>
      <Button asChild><Link href="/">მთავარზე დაბრუნება</Link></Button>
    </div>
  );
}
