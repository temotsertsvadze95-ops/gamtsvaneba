"use client";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type ConfirmOptions = { title: string; description?: string; confirmLabel?: string };

/**
 * In-app replacement for window.confirm: `const [ask, confirmDialog] = useConfirm()`,
 * render `{confirmDialog}`, then `if (!(await ask({ title }))) return;`.
 * The confirm button is a red hairline (destructive), cancel is the plain outline.
 */
export function useConfirm() {
  const [state, setState] = useState<{ opts: ConfirmOptions; resolve: (ok: boolean) => void } | null>(null);
  const ask = useCallback((opts: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ opts, resolve })), []);
  const close = (ok: boolean) => {
    state?.resolve(ok);
    setState(null);
  };
  const confirmDialog = (
    <Dialog open={!!state} onOpenChange={(open) => !open && close(false)}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{state?.opts.title}</DialogTitle>
          {state?.opts.description && <DialogDescription>{state.opts.description}</DialogDescription>}
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>გაუქმება</Button>
          <Button variant="outline" className="border-red-300/70 text-red-100 hover:bg-red-500/15" onClick={() => close(true)}>
            {state?.opts.confirmLabel ?? "წაშლა"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
  return [ask, confirmDialog] as const;
}
