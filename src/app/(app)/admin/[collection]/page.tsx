"use client";
import { use, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Eye, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/use-api";
import { Empty, ErrorBox, FilterBar, LoadingList, PageHeader, SearchInput, Spinner } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useConfirm } from "@/components/confirm";
import { api, qs } from "@/lib/fetcher";
import { fmtDateTime } from "@/lib/format";
import { ADMIN_COLLECTIONS, FILTER_OPS, type AdminFilter, type FilterOp } from "@/lib/admin-collections";

type Doc = Record<string, unknown>;
type ListRes = { docs: Doc[]; total: number; page: number; pageSize: number; fields: string[]; sort: string; dir: 1 | -1 };

/** Ids arrive as Extended JSON ({$oid}) or plain strings (counters, sessions). */
const idOf = (d: Doc) => {
  const id = d._id as { $oid?: string } | string | number;
  return typeof id === "object" && id?.$oid ? id.$oid : String(id);
};

function Cell({ v }: { v: unknown }) {
  if (v === null || v === undefined) return <span className="text-muted-foreground">—</span>;
  if (typeof v === "boolean") return <span className={v ? "text-lime" : "text-muted-foreground"}>{v ? "true" : "false"}</span>;
  if (typeof v === "object" && !Array.isArray(v)) {
    const o = v as { $oid?: string; $date?: string | { $numberLong: string } };
    if (o.$oid) return <span title={o.$oid} className="font-mono text-xs">…{o.$oid.slice(-6)}</span>;
    if (o.$date) return <span className="whitespace-nowrap">{fmtDateTime(typeof o.$date === "string" ? o.$date : new Date(Number(o.$date.$numberLong)))}</span>;
  }
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return <span title={s.length > 48 ? s : undefined} className={typeof v === "string" ? "" : "font-mono text-xs"}>{s.length > 48 ? `${s.slice(0, 48)}…` : s}</span>;
}

export default function AdminCollectionPage({ params }: { params: Promise<{ collection: string }> }) {
  const name = decodeURIComponent(use(params).collection);
  const cfg = ADMIN_COLLECTIONS[name];
  const [ask, confirmDialog] = useConfirm();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<AdminFilter[]>([]);
  const [sort, setSort] = useState<{ field: string; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(0);
  const [dialog, setDialog] = useState<{ mode: "view" | "edit" | "create"; doc: Doc } | null>(null);

  // search waits for a pause in typing; any filter change starts again from page 1
  useEffect(() => {
    const t = setTimeout(() => { setQ(search); setPage(0); }, 300);
    return () => clearTimeout(t);
  }, [search]);
  const complete = filters.filter((f) => f.field && (f.op === "exists" || f.value.trim()));
  const url = `/api/admin/${encodeURIComponent(name)}${qs({
    q, filters: complete.length ? JSON.stringify(complete) : null, sort: sort?.field, dir: sort?.dir, page: page || null,
  })}`;
  const { data, error, loading, reload } = useApi<ListRes>(url);
  const fields = data?.fields ?? [];
  const columns = fields.slice(0, 7);

  const setFilter = (i: number, patch: Partial<AdminFilter>) => { setFilters(filters.map((f, j) => (j === i ? { ...f, ...patch } : f))); setPage(0); };
  const toggleSort = (field: string) => {
    setSort(data?.sort === field ? { field, dir: data.dir === 1 ? -1 : 1 } : { field, dir: -1 });
    setPage(0);
  };

  async function remove(d: Doc) {
    if (!(await ask({ title: "წავშალოთ ჩანაწერი?", description: `${name} · ${idOf(d)}. წაშლა შეუქცევადია.` }))) return;
    try {
      await api(`/api/admin/${encodeURIComponent(name)}/${encodeURIComponent(idOf(d))}`, { method: "DELETE" });
      toast.success("წაიშალა");
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  function create() {
    // a template with the collection's fields, so the admin sees the expected shape
    const template: Doc = Object.fromEntries(fields.filter((f) => f !== "_id").map((f) => [f, null]));
    if ("createdAt" in template) template.createdAt = { $date: new Date().toISOString() };
    setDialog({ mode: "create", doc: template });
  }

  if (!cfg) return <ErrorBox message="კოლექცია ვერ მოიძებნა" />;
  const from = data ? data.page * data.pageSize : 0;

  return (
    <>
      {confirmDialog}
      <PageHeader back="/admin" title={cfg.label} description={<span className="font-mono">{name}{data && ` · ${data.total.toLocaleString()} ჩანაწერი`}</span>}
        actions={<Button onClick={create} disabled={!data}><Plus /> ახალი</Button>}
      />

      <FilterBar active={complete.length} search={<SearchInput placeholder="ძებნა ტექსტურ ველებში ან ID-ით" value={search} onChange={(e) => setSearch(e.target.value)} className="md:max-w-md" />}>
        <div className="grid gap-2">
          {filters.map((f, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <div className="w-44"><NativeSelect aria-label="ველი" value={f.field} onChange={(e) => setFilter(i, { field: e.target.value })}>
                <option value="">— ველი —</option>
                {fields.map((x) => <option key={x} value={x}>{x}</option>)}
              </NativeSelect></div>
              <div className="w-32"><NativeSelect aria-label="ოპერატორი" value={f.op} onChange={(e) => setFilter(i, { op: e.target.value as FilterOp })}>
                {Object.entries(FILTER_OPS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </NativeSelect></div>
              {f.op === "exists" ? (
                <div className="w-32"><NativeSelect aria-label="მნიშვნელობა" value={f.value || "true"} onChange={(e) => setFilter(i, { value: e.target.value })}>
                  <option value="true">კი</option><option value="false">არა</option>
                </NativeSelect></div>
              ) : (
                <Input aria-label="მნიშვნელობა" placeholder="მნიშვნელობა" value={f.value} onChange={(e) => setFilter(i, { value: e.target.value })} className="w-52" />
              )}
              <Button size="icon" variant="ghost" aria-label="ფილტრის მოხსნა" onClick={() => { setFilters(filters.filter((_, j) => j !== i)); setPage(0); }}><X /></Button>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setFilters([...filters, { field: "", op: "eq", value: "" }])}><Plus /> ფილტრი</Button>
            {(filters.length > 0 || search) && <Button variant="ghost" size="sm" onClick={() => { setFilters([]); setSearch(""); setPage(0); }}>გასუფთავება</Button>}
          </div>
        </div>
      </FilterBar>

      {error && <ErrorBox message={error} />}
      {!data ? !error && <LoadingList /> : !data.docs.length ? <Empty title="ჩანაწერი არ მოიძებნა" /> : (
        <div className="surface overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((f) => (
                  <TableHead key={f}>
                    <button type="button" onClick={() => toggleSort(f)} className="inline-flex items-center gap-1 font-mono text-xs">
                      {f}{data.sort === f && (data.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                    </button>
                  </TableHead>
                ))}
                <TableHead className="text-right">{loading && <Spinner className="ml-auto size-4" />}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.docs.map((d) => (
                <TableRow key={idOf(d)}>
                  {columns.map((f) => <TableCell key={f} className="max-w-64 whitespace-nowrap">{<Cell v={d[f]} />}</TableCell>)}
                  <TableCell className="text-right whitespace-nowrap">
                    <Button size="icon" variant="ghost" aria-label="ნახვა" onClick={() => setDialog({ mode: "view", doc: d })}><Eye /></Button>
                    <Button size="icon" variant="ghost" aria-label="რედაქტირება" onClick={() => setDialog({ mode: "edit", doc: d })}><Pencil /></Button>
                    <Button size="icon" variant="ghost" aria-label="წაშლა" onClick={() => remove(d)}><Trash2 /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {data && data.total > data.pageSize && (
        <div className="mt-4 flex items-center justify-end gap-2 text-sm">
          <span className="text-muted-foreground tabular-nums">{from + 1}–{Math.min(from + data.pageSize, data.total)} / {data.total}</span>
          <Button size="icon" variant="outline" aria-label="წინა გვერდი" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft /></Button>
          <Button size="icon" variant="outline" aria-label="შემდეგი გვერდი" disabled={from + data.pageSize >= data.total} onClick={() => setPage(page + 1)}><ChevronRight /></Button>
        </div>
      )}

      {dialog && <DocDialog name={name} {...dialog} onMode={(mode) => setDialog({ ...dialog, mode })} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); reload(); }} />}
    </>
  );
}

function DocDialog({ name, mode, doc, onMode, onClose, onSaved }: {
  name: string; mode: "view" | "edit" | "create"; doc: Doc; onMode: (m: "edit") => void; onClose: () => void; onSaved: () => void;
}) {
  const [text, setText] = useState(() => JSON.stringify(doc, null, 2));
  const [busy, setBusy] = useState(false);
  const readOnly = mode === "view";

  async function save(e: React.FormEvent) {
    e.preventDefault();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      toast.error(`JSON შეცდომა: ${(err as Error).message}`);
      return;
    }
    setBusy(true);
    try {
      const base = `/api/admin/${encodeURIComponent(name)}`;
      if (mode === "create") await api(base, { json: { doc: parsed } });
      else await api(`${base}/${encodeURIComponent(idOf(doc))}`, { method: "PUT", json: { doc: parsed } });
      toast.success("შენახულია");
      onSaved();
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "ახალი ჩანაწერი" : mode === "edit" ? "რედაქტირება" : "ჩანაწერი"}</DialogTitle>
          <DialogDescription className="font-mono">
            {name}{mode !== "create" && ` · ${idOf(doc)}`}
            {!readOnly && <span className="mt-1 block font-sans">Extended JSON: ID — {"{\"$oid\": \"…\"}"}, თარიღი — {"{\"$date\": \"…\"}"}. წაშლილი ველი ბაზიდანაც წაიშლება.</span>}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="grid gap-3">
          <Textarea aria-label="დოკუმენტი (JSON)" value={text} onChange={(e) => setText(e.target.value)} readOnly={readOnly} spellCheck={false} className="min-h-80 font-mono text-xs leading-relaxed" />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>დახურვა</Button>
            {readOnly
              ? <Button type="button" onClick={() => onMode("edit")}><Pencil /> რედაქტირება</Button>
              : <Button type="submit" disabled={busy}>{busy && <Spinner />} შენახვა</Button>}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
