"use client";
import { useState } from "react";
import { Leaf, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/use-api";
import { useUser } from "@/components/user-provider";
import { Empty, ErrorBox, Field, LoadingList, PageHeader, Spinner } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/fetcher";
import { PLANT_KINDS, PLANT_KIND_LABELS, type PlantKind } from "@/lib/constants";
import type { SpeciesDTO } from "@/lib/types";
import { useConfirm } from "@/components/confirm";

const INTERVALS = [
  ["wateringDays", "მორწყვა"],
  ["sprayingDays", "შეწამვლა"],
  ["fertilizingDays", "განოყიერება"],
  ["pruningDays", "გასხვლა"],
  ["inspectionDays", "დათვალიერება"],
] as const;

export default function SpeciesPage() {
  const [ask, confirmDialog] = useConfirm();
  const { isAdmin } = useUser();
  const { data, error, reload } = useApi<{ species: SpeciesDTO[] }>("/api/species");
  const [editing, setEditing] = useState<SpeciesDTO | "new" | null>(null);

  async function remove(s: SpeciesDTO) {
    if (!(await ask({ title: `წავშალოთ "${s.name}"?` }))) return;
    try {
      await api(`/api/species/${s._id}`, { method: "DELETE" });
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <>
      {confirmDialog}
      <PageHeader photo="leaves"
        title="სახეობების კატალოგი"
        description="რამდენ დღეში ერთხელ სჭირდება მოვლა. ახალ გრაფიკს ეს ვადები ავტომატურად შეევსება"
        actions={isAdmin && <Button onClick={() => setEditing("new")}><Plus /> სახეობა</Button>}
      />
      {error && <ErrorBox message={error} />}
      {!data ? <LoadingList /> : !data.species.length ? <Empty icon={Leaf} title="კატალოგი ცარიელია" /> : (
        <>
        {/* phones: one card per species */}
        <div className="space-y-2 md:hidden">
          {data.species.map((s) => (
            <div key={s._id} className="surface p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{s.name} <span className="text-xs font-normal text-muted-foreground">· {PLANT_KIND_LABELS[s.kind]}</span></p>
                  {s.latinName && <i className="text-xs text-muted-foreground">{s.latinName}</i>}
                </div>
                {isAdmin && (
                  <div className="flex shrink-0">
                    <Button size="icon" variant="ghost" onClick={() => setEditing(s)} aria-label="რედაქტირება"><Pencil /></Button>
                    <Button size="icon" variant="ghost" onClick={() => remove(s)} aria-label="წაშლა"><Trash2 /></Button>
                  </div>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {INTERVALS.filter(([k]) => s[k]).map(([k, l]) => (
                  <span key={k} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs">{l}: {s[k]} დღე</span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="hidden surface md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>დასახელება</TableHead><TableHead>ტიპი</TableHead>
                {INTERVALS.map(([, l]) => <TableHead key={l}>{l}</TableHead>)}
                {isAdmin && <TableHead />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.species.map((s) => (
                <TableRow key={s._id}>
                  <TableCell><div className="font-medium">{s.name}</div>{s.latinName && <i className="text-xs text-muted-foreground">{s.latinName}</i>}</TableCell>
                  <TableCell>{PLANT_KIND_LABELS[s.kind]}</TableCell>
                  {INTERVALS.map(([k]) => <TableCell key={k}>{s[k] ?? "—"}</TableCell>)}
                  {isAdmin && (
                    <TableCell className="text-right whitespace-nowrap">
                      <Button size="icon" variant="ghost" onClick={() => setEditing(s)} aria-label="რედაქტირება"><Pencil /></Button>
                      <Button size="icon" variant="ghost" onClick={() => remove(s)} aria-label="წაშლა"><Trash2 /></Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        </>
      )}
      {editing && <SpeciesDialog species={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </>
  );
}

function SpeciesDialog({ species, onClose, onSaved }: { species: SpeciesDTO | null; onClose: () => void; onSaved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState<Record<string, string>>({
    name: species?.name ?? "",
    latinName: species?.latinName ?? "",
    kind: species?.kind ?? "tree",
    ...Object.fromEntries(INTERVALS.map(([k]) => [k, species?.[k]?.toString() ?? ""])),
  });
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = {
        name: f.name,
        latinName: f.latinName || undefined,
        kind: f.kind as PlantKind,
        ...Object.fromEntries(INTERVALS.map(([k]) => [k, f[k] ? Number(f[k]) : null])),
      };
      if (species) await api(`/api/species/${species._id}`, { method: "PATCH", json: body });
      else await api("/api/species", { json: body });
      toast.success("შენახულია");
      onSaved();
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{species ? "სახეობის რედაქტირება" : "ახალი სახეობა"}</DialogTitle>
          <DialogDescription>ინტერვალები დღეებში; დატოვეთ ცარიელი თუ არ საჭიროებს.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          <Field label="დასახელება"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="ლათინური სახელი"><Input value={f.latinName} onChange={(e) => setF({ ...f, latinName: e.target.value })} /></Field>
          <Field label="ტიპი" className="sm:col-span-2">
            <NativeSelect value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
              {PLANT_KINDS.map((k) => <option key={k} value={k}>{PLANT_KIND_LABELS[k]}</option>)}
            </NativeSelect>
          </Field>
          {INTERVALS.map(([k, l]) => (
            <Field key={k} label={`${l} (დღე)`}><Input type="number" min={1} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>
          ))}
          <DialogFooter className="sm:col-span-2"><Button type="submit" disabled={busy}>{busy && <Spinner />} შენახვა</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
