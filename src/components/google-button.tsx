import { Button } from "@/components/ui/button";

/** Full-page link to /api/auth/google, which redirects to Google and back. */
export function GoogleButton({ href, label }: { href: string; label: string }) {
  return (
    <>
      <Button asChild variant="outline" size="lg" className="w-full">
        <a href={href}>
          <svg viewBox="0 0 24 24" aria-hidden className="size-4">
            <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.7 2.3 2.4 6.6 2.4 12s4.3 9.7 9.6 9.7c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
            <path fill="#4285F4" d="M21.2 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.5-2.3 3.3l3.1 2.4c1.8-1.7 2.9-4.2 2.9-8z" />
            <path fill="#FBBC05" d="M6.4 14.3c-.2-.7-.4-1.4-.4-2.3s.1-1.6.4-2.3L3.2 7.3C2.5 8.7 2.2 10.3 2.2 12s.4 3.3 1.1 4.7l3.1-2.4z" />
            <path fill="#34A853" d="M12 21.7c2.6 0 4.8-.9 6.4-2.4l-3.1-2.4c-.9.6-2 1-3.3 1-2.5 0-4.6-1.7-5.4-4l-3.2 2.5c1.6 3.2 4.9 5.3 8.6 5.3z" />
          </svg>
          {label}
        </a>
      </Button>
      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-hairline/60" /> ან <span className="h-px flex-1 bg-hairline/60" />
      </div>
    </>
  );
}
