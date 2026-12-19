import "server-only";
/**
 * Georgian demo dataset that exercises every screen and state of the app:
 *  - 9 users (admin, 2 managers, 6 employees — one deactivated) + 2 pending invites
 *  - 12 species, 8 Tbilisi areas (one without a map pin and without a manager)
 *  - 120 plants in all four health states, with multi-step health histories and photos
 *  - 12 recurring schedules (one paused), open tasks in every status / priority / type,
 *    overdue / today / upcoming / unassigned, and ~45 completed tasks with photo proof
 *  - open + resolved issues (with and without photos / linked tasks), read + unread notifications
 *
 * Deterministic (fixed random seed) so screenshots are comparable between runs.
 * Used by `npm run seed` and by demo mode (`DEMO_MODE=true`, see /api/demo/*).
 */
import { ObjectId, type Db } from "mongodb";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { readFileSync } from "fs";
import path from "path";
import { savePhotosBulk } from "./photo-store";
import type { PhotoScene } from "./sample-photo";
import { TASK_TYPE_LABELS, type HealthStatus, type Priority, type TaskStatus, type TaskType } from "./constants";

export const DEMO_PASSWORD = "Demo12345";

/** One-click demo login targets */
export const DEMO_ACCOUNTS = {
  admin: "admin@demo.ge",
  manager: "manager1@demo.ge",
  employee: "employee1@demo.ge",
} as const;

export const APP_COLLECTIONS = ["users", "sessions", "invites", "areas", "plants", "species", "tasks", "schedules", "healthLogs", "issues", "notifications", "counters"];

export interface DemoSeedSummary {
  users: { role: string; email: string }[];
  species: number;
  areas: number;
  plants: number;
  tasks: number;
  schedules: number;
  issues: number;
  photos: number;
}

// ── deterministic randomness ───────────────────────────────────────────
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface UserSeed { _id: ObjectId; name: string; email: string; role: "admin" | "manager" | "employee"; phone?: string; managerId: ObjectId | null; active: boolean; passwordHash: string; createdAt: Date }
interface AreaSeed { _id: ObjectId; code: string; name: string; type: string; address: string; location: { lat: number; lng: number } | null; description?: string; sizeSqm: number | null; managerIds: ObjectId[]; createdBy: ObjectId; createdAt: Date }
interface SpeciesSeed { _id: ObjectId; name: string; latinName: string; kind: string; wateringDays: number | null; sprayingDays: number | null; fertilizingDays: number | null; pruningDays: number | null; inspectionDays: number | null; createdAt: Date }
interface PlantSeed { _id: ObjectId; tagId: string; areaId: ObjectId; speciesId: ObjectId; plantedAt: Date | null; health: HealthStatus; location: { lat: number; lng: number } | null; notes: string; lastMaintenanceAt: Date | null; nextMaintenanceAt: Date | null; createdBy: ObjectId; createdAt: Date }
interface TaskSeed {
  _id: ObjectId; title: string; type: TaskType; targetType: "plant" | "area"; areaId: ObjectId; plantId: ObjectId | null; assigneeId: ObjectId | null;
  createdBy: ObjectId; priority: Priority; dueDate: Date; status: TaskStatus; notes?: string; scheduleId: ObjectId | null; issueId: ObjectId | null;
  startedAt?: Date | null; completedAt?: Date | null; completedBy?: ObjectId; completionNote?: string; photoIds: ObjectId[]; createdAt: Date;
}
interface ScheduleSeed { _id: ObjectId; targetType: "plant" | "area"; areaId: ObjectId; plantId: ObjectId | null; taskType: TaskType; intervalDays: number; assigneeId: ObjectId | null; priority: Priority; nextDueAt: Date; active: boolean; notes?: string; createdBy: ObjectId; createdAt: Date }
interface LogSeed { plantId: ObjectId; status: HealthStatus; previousStatus?: HealthStatus; note: string; photoId: ObjectId | null; userId: ObjectId; taskId?: ObjectId; createdAt: Date }

/** Inserts the demo dataset. Caller must make sure the database has no users yet. */
export async function seedDemoData(db: Db): Promise<DemoSeedSummary> {
  const rand = mulberry32(20261214);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)];
  const int = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  const now = new Date();
  /** date N days from today (negative = past) at a working hour */
  const at = (days: number, hour = int(8, 17)) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(hour, int(0, 59), 0, 0);
    return d;
  };
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // ── photos: queued here, written in bulk at the end ─────────────────
  const imageCache = new Map<string, Buffer>();
  const photoQueue: { id: ObjectId; buffer: Buffer; filename: string; contentType: string; metadata: Record<string, unknown> }[] = [];
  const photo = (scene: PhotoScene, by: ObjectId, when: Date) => {
    const variant = photoQueue.length % 3;
    const key = `${scene}:${variant}`;
    // graded field photos (public/photos/field): three per scene
    if (!imageCache.has(key)) imageCache.set(key, readFileSync(path.join(process.cwd(), "public/photos/field", `${scene}-${variant}.jpg`)));
    const id = new ObjectId();
    photoQueue.push({ id, buffer: imageCache.get(key)!, filename: `${scene}-${photoQueue.length + 1}.jpg`, contentType: "image/jpeg", metadata: { uploadedBy: by, demo: true, uploadDate: when } });
    return id;
  };

  // ── users ───────────────────────────────────────────────────────────
  const user = (name: string, email: string, role: UserSeed["role"], extra: Partial<UserSeed> = {}): UserSeed => ({
    _id: new ObjectId(), name, email, role, managerId: null, active: true, passwordHash: hash, createdAt: at(-90), ...extra,
  });
  const admin = user("ნინო ბერიძე", "admin@demo.ge", "admin", { phone: "+995 599 10 20 30" });
  const m1 = user("გიორგი კაპანაძე", "manager1@demo.ge", "manager", { phone: "+995 577 11 22 33" });
  const m2 = user("თამარ ლომიძე", "manager2@demo.ge", "manager", { phone: "+995 555 44 55 66" });
  const e1 = user("ლევან მაისურაძე", "employee1@demo.ge", "employee", { managerId: m1._id, phone: "+995 591 00 11 22" });
  const e2 = user("ანა ჯაფარიძე", "employee2@demo.ge", "employee", { managerId: m1._id });
  const e3 = user("დავით გელაშვილი", "employee3@demo.ge", "employee", { managerId: m2._id, phone: "+995 593 33 44 55" });
  const e4 = user("მარიამ ხუციშვილი", "employee4@demo.ge", "employee", { managerId: m2._id });
  const e5 = user("ნიკა ბოლქვაძე", "employee5@demo.ge", "employee", { managerId: m1._id });
  const e6 = user("სოფო ქავთარაძე", "employee6@demo.ge", "employee", { managerId: m2._id, active: false });
  const users = [admin, m1, m2, e1, e2, e3, e4, e5, e6];
  const team = (m: UserSeed) => users.filter((u) => u.active && u.managerId?.equals(m._id));

  // ── species ─────────────────────────────────────────────────────────
  const sp = (name: string, latinName: string, kind: string, w: number | null, s: number | null, f: number | null, p: number | null, i: number | null): SpeciesSeed => ({
    _id: new ObjectId(), name, latinName, kind, wateringDays: w, sprayingDays: s, fertilizingDays: f, pruningDays: p, inspectionDays: i, createdAt: at(-90),
  });
  const S = {
    tilia: sp("ცაცხვი", "Tilia cordata", "tree", 10, 60, 120, 365, 30),
    platanus: sp("ჭადარი", "Platanus orientalis", "tree", 10, 60, 180, 365, 30),
    aesculus: sp("ცხენის წაბლი", "Aesculus hippocastanum", "tree", 10, 30, 180, 365, 30),
    cupressus: sp("კვიპაროსი", "Cupressus sempervirens", "tree", 14, 90, 180, 180, 60),
    acer: sp("ნეკერჩხალი", "Acer platanoides", "tree", 10, 60, 180, 365, 30),
    robinia: sp("აკაცია", "Robinia pseudoacacia", "tree", 14, 90, 180, 365, 60),
    juglans: sp("კაკალი", "Juglans regia", "tree", 14, 60, 180, 365, 30),
    pinus: sp("ელდარის ფიჭვი", "Pinus eldarica", "tree", 21, 90, 365, 365, 60),
    buxus: sp("ბზა", "Buxus sempervirens", "shrub", 7, 30, 60, 60, 30),
    rosa: sp("ვარდი", "Rosa", "flower", 3, 14, 30, 90, 14),
    lavandula: sp("ლავანდა", "Lavandula angustifolia", "flower", 7, null, 60, 180, 30),
    poa: sp("გაზონი", "Poa pratensis", "grass", 2, null, 30, 14, 14),
  };
  const species = Object.values(S);

  // ── areas ───────────────────────────────────────────────────────────
  let areaSeq = 0;
  const area = (name: string, type: string, address: string, loc: [number, number] | null, managers: UserSeed[], sizeSqm: number | null, description?: string): AreaSeed => ({
    _id: new ObjectId(), code: `A-${String(++areaSeq).padStart(3, "0")}`, name, type, address, location: loc ? { lat: loc[0], lng: loc[1] } : null,
    description, sizeSqm, managerIds: managers.map((m) => m._id), createdBy: admin._id, createdAt: at(-88),
  });
  const A = {
    vake: area("ვაკის პარკი", "park", "ილია ჭავჭავაძის გამზ. 72", [41.7065, 44.7509], [m1], 210000, "ქალაქის ერთ-ერთი უდიდესი პარკი. ცენტრალურ ხეივანში ისტორიული ცაცხვები და ჭადრებია."),
    mziuri: area("მზიურის პარკი", "park", "ჭავჭავაძის გამზ. / მზიური", [41.7092, 44.7665], [m1], 60000, "საბავშვო მოედნები და ავტომატური სარწყავი სისტემა."),
    rustaveli: area("რუსთაველის გამზირი", "street", "შოთა რუსთაველის გამზირი", [41.6994, 44.7973], [m2], null, "ქუჩის ჭადრები — ინტენსიური მოძრაობის ზონა."),
    april9: area("9 აპრილის ბაღი", "square", "რუსთაველის გამზ. 14", [41.6973, 44.7998], [m2], 15000),
    saburtalo: area("საბურთალოს ეზო #12", "courtyard", "ვაჟა-ფშაველას გამზ. 12", [41.7248, 44.7562], [m1, m2], 2500),
    mtatsminda: area("მთაწმინდის პარკი", "park", "მთაწმინდის პლატო", [41.6948, 44.7857], [m2], 100000, "ფერდობზე მდებარე პარკი — რწყვა რთულია ზაფხულში."),
    aghmashenebeli: area("აღმაშენებლის გამზირი", "street", "დავით აღმაშენებლის გამზირი", [41.7106, 44.8007], [m1], null),
    dighomi: area("დიღმის ჭალები — ახალი ნარგაობა", "other", "დიღმის ჭალები, თბილისი", null, [], 35000, "2026 წლის შემოდგომის ახალი დარგვის ზონა. მენეჯერი ჯერ არ არის დანიშნული."),
  };
  const areas = Object.values(A);
  const areaMgr = (a: AreaSeed) => users.find((u) => a.managerIds[0]?.equals(u._id)) ?? m1;

  // ── plants ──────────────────────────────────────────────────────────
  const plan: [AreaSeed, number, SpeciesSeed[]][] = [
    [A.vake, 22, [S.tilia, S.tilia, S.platanus, S.aesculus, S.acer, S.cupressus, S.buxus, S.rosa]],
    [A.mziuri, 18, [S.acer, S.tilia, S.robinia, S.juglans, S.buxus, S.lavandula, S.poa]],
    [A.rustaveli, 16, [S.platanus, S.platanus, S.tilia, S.acer]],
    [A.april9, 12, [S.cupressus, S.rosa, S.rosa, S.lavandula, S.poa, S.buxus, S.tilia]],
    [A.saburtalo, 8, [S.acer, S.robinia, S.buxus, S.juglans]],
    [A.mtatsminda, 20, [S.pinus, S.pinus, S.cupressus, S.robinia, S.acer, S.juglans]],
    [A.aghmashenebeli, 14, [S.platanus, S.acer, S.robinia, S.tilia]],
    [A.dighomi, 10, [S.pinus, S.juglans, S.acer]],
  ];
  const plantNotes = ["ფუღურო ღეროს ქვედა ნაწილში", "ისტორიული ხე — 80 წელზე მეტის", "ნერგი სანერგიდან #3", "ფესვები ტროტუარს აზიანებს", "ელექტროგადამცემ ხაზთან ახლოს", "მოჭრილი ტოტების ადგილი დამუშავებულია"];
  let plantSeq = 0;
  const plants: PlantSeed[] = [];
  for (const [a, n, pool] of plan) {
    for (let k = 0; k < n; k++) {
      const r = rand();
      const health: HealthStatus =
        a === A.dighomi ? (r < 0.8 ? "newly_planted" : r < 0.9 ? "healthy" : "dried_out")
        : r < 0.72 ? "healthy" : r < 0.8 ? "newly_planted" : r < 0.92 ? "damaged" : "dried_out";
      const spec = health === "newly_planted" && a !== A.dighomi ? pick([S.acer, S.tilia, S.rosa]) : pick(pool);
      const loc = a.location && rand() > 0.08
        ? { lat: +(a.location.lat + (rand() - 0.5) * 0.0036).toFixed(6), lng: +(a.location.lng + (rand() - 0.5) * 0.0048).toFixed(6) }
        : null;
      const plantedAt = health === "newly_planted" ? at(-int(6, 80)) : rand() < 0.06 ? null : at(-365 * int(3, 45));
      plants.push({
        _id: new ObjectId(), tagId: `T-${String(++plantSeq).padStart(5, "0")}`, areaId: a._id, speciesId: spec._id, plantedAt, health,
        location: loc, notes: rand() < 0.18 ? pick(plantNotes) : "", lastMaintenanceAt: null, nextMaintenanceAt: null, createdBy: admin._id, createdAt: at(-85),
      });
    }
  }
  const plantsIn = (a: AreaSeed, h?: HealthStatus) => plants.filter((p) => p.areaId.equals(a._id) && (!h || p.health === h));
  const areaOf = (p: PlantSeed) => areas.find((a) => a._id.equals(p.areaId))!;
  const workerFor = (a: AreaSeed) => (a.managerIds.length ? pick(team(areaMgr(a))) : e5);

  // ── health histories ────────────────────────────────────────────────
  const logs: LogSeed[] = [];
  const damageNotes = ["ქარმა ტოტი მოტეხა", "ქერქი დაზიანებულია მანქანის დაჯახებით", "ფოთლებზე მავნებლის კვალია", "ფესვთა ყელი დაზიანებულია სამშენებლო სამუშაოებისას", "ნაწილობრივ გამხმარი კენწერო"];
  for (const p of plants) {
    const a = areaOf(p);
    logs.push({ plantId: p._id, status: p.health === "newly_planted" ? "newly_planted" : "healthy", note: p.health === "newly_planted" ? "დარგვა" : "რეგისტრაცია (ინვენტარიზაცია)", photoId: null, userId: admin._id, createdAt: p.health === "newly_planted" && p.plantedAt ? p.plantedAt : at(-85) });
    const w = workerFor(a);
    if (p.health === "damaged") {
      const when = at(-int(2, 12));
      logs.push({ plantId: p._id, status: "damaged", previousStatus: "healthy", note: pick(damageNotes), photoId: photo("damaged", w._id, when), userId: w._id, createdAt: when });
    } else if (p.health === "dried_out") {
      const w1 = at(-int(22, 35));
      const w2 = at(-int(1, 10));
      if (a !== A.dighomi) logs.push({ plantId: p._id, status: "damaged", previousStatus: "healthy", note: "ფოთლები ყვითლდება, წყალი აკლია", photoId: null, userId: w._id, createdAt: w1 });
      logs.push({ plantId: p._id, status: "dried_out", previousStatus: a === A.dighomi ? "newly_planted" : "damaged", note: a === A.dighomi ? "ნერგი არ გაიხარა" : "ხე სრულად გამხმარია", photoId: photo("dried", w._id, w2), userId: w._id, createdAt: w2 });
    } else if (p.health === "healthy" && rand() < 0.15) {
      const w1 = at(-int(35, 50));
      const w2 = at(-int(15, 25));
      logs.push({ plantId: p._id, status: "damaged", previousStatus: "healthy", note: pick(damageNotes), photoId: photo("damaged", w._id, w1), userId: w._id, createdAt: w1 });
      logs.push({ plantId: p._id, status: "healthy", previousStatus: "damaged", note: "გასხვლის შემდეგ აღდგა", photoId: photo("pruned", w._id, w2), userId: w._id, createdAt: w2 });
    }
  }

  // ── tasks & schedules ───────────────────────────────────────────────
  const tasks: TaskSeed[] = [];
  const schedules: ScheduleSeed[] = [];
  const sceneFor: Record<TaskType, PhotoScene[]> = {
    watering: ["pipe"], spraying: ["tree"], fertilizing: ["flowers", "tree"], pruning: ["pruned"], replacement: ["sapling"], inspection: ["tree", "pruned"],
  };
  const doneNotes: Record<TaskType, string[]> = {
    watering: ["მოირწყა მთელი ტერიტორია", "მორწყვა შესრულდა, სარწყავი სისტემა გამართულია", "ხელით მოირწყა ახალი ნერგები"],
    spraying: ["შეწამვლა ჩატარდა ბიოპრეპარატით", "დამუშავდა მავნებლის საწინააღმდეგოდ"],
    fertilizing: ["შეტანილია კომპლექსური სასუქი", "განოყიერდა ორგანული სასუქით"],
    pruning: ["მოიჭრა გამხმარი და საშიში ტოტები", "ფორმირების გასხვლა შესრულდა"],
    replacement: ["ძველი ხე ამოღებულია, დაირგო ახალი ნერგი", "ჩანაცვლება შესრულდა, ნერგი მიმაგრებულია საყრდენზე"],
    inspection: ["დათვალიერდა, პრობლემა არ გამოვლინდა", "ვიზუალური შემოწმება ჩატარდა"],
  };
  const titleOf = (type: TaskType, a: AreaSeed, p?: PlantSeed | null) => `${TASK_TYPE_LABELS[type]} — ${p ? p.tagId : a.name}`;

  const addTask = (o: { type: TaskType; area: AreaSeed; plant?: PlantSeed | null; assignee: UserSeed | null; createdBy?: UserSeed; priority?: Priority; due: Date; status?: TaskStatus; notes?: string; scheduleId?: ObjectId; issueId?: ObjectId; title?: string }) => {
    const status = o.status ?? "pending";
    const t: TaskSeed = {
      _id: new ObjectId(), title: o.title ?? titleOf(o.type, o.area, o.plant), type: o.type, targetType: o.plant ? "plant" : "area", areaId: o.area._id, plantId: o.plant?._id ?? null,
      assigneeId: o.assignee?._id ?? null, createdBy: (o.createdBy ?? (o.area.managerIds.length ? areaMgr(o.area) : admin))._id, priority: o.priority ?? "medium",
      dueDate: o.due, status, notes: o.notes, scheduleId: o.scheduleId ?? null, issueId: o.issueId ?? null, photoIds: [], createdAt: new Date(Math.min(o.due.getTime(), now.getTime()) - 3 * 864e5),
    };
    if (status === "in_progress") t.startedAt = new Date(now.getTime() - int(1, 5) * 3600e3);
    if (status === "completed") {
      const doneAt = new Date(Math.min(o.due.getTime() + int(0, 1) * 864e5, now.getTime() - 3600e3));
      const by = o.assignee ?? workerFor(o.area);
      t.assigneeId = by._id;
      t.startedAt = new Date(doneAt.getTime() - int(1, 4) * 3600e3);
      t.completedAt = doneAt;
      t.completedBy = by._id;
      t.completionNote = pick(doneNotes[o.type]);
      const n = rand() < 0.35 ? 2 : 1;
      for (let i = 0; i < n; i++) t.photoIds.push(photo(pick(sceneFor[o.type]), by._id, doneAt));
    }
    tasks.push(t);
    return t;
  };

  const addSchedule = (o: { area: AreaSeed; plant?: PlantSeed; type: TaskType; every: number; assignee: UserSeed | null; priority?: Priority; nextDue: number; status?: TaskStatus; active?: boolean; notes?: string; history?: number }) => {
    const s: ScheduleSeed = {
      _id: new ObjectId(), targetType: o.plant ? "plant" : "area", areaId: o.area._id, plantId: o.plant?._id ?? null, taskType: o.type, intervalDays: o.every,
      assigneeId: o.assignee?._id ?? null, priority: o.priority ?? "medium", nextDueAt: at(o.nextDue, 10), active: o.active ?? true, notes: o.notes,
      createdBy: (o.area.managerIds.length ? areaMgr(o.area) : admin)._id, createdAt: at(-60),
    };
    schedules.push(s);
    // past occurrences (completed with photos) …
    for (let h = o.history ?? 2; h >= 1; h--) {
      const due = at(o.nextDue - o.every * h, 10);
      if (due < now) addTask({ type: o.type, area: o.area, plant: o.plant, assignee: o.assignee, priority: s.priority, due, status: "completed", scheduleId: s._id, notes: o.notes });
    }
    // … and the current open one (paused schedules have none)
    if (s.active) addTask({ type: o.type, area: o.area, plant: o.plant, assignee: o.assignee, priority: s.priority, due: s.nextDueAt, status: o.status ?? "pending", scheduleId: s._id, notes: o.notes });
    return s;
  };

  addSchedule({ area: A.vake, type: "watering", every: 3, assignee: e1, nextDue: 0, history: 3, notes: "ცენტრალური ხეივანი და ვარდების კვალი" });
  addSchedule({ area: A.mziuri, type: "watering", every: 3, assignee: e2, nextDue: -1, history: 2 });
  addSchedule({ area: A.rustaveli, type: "watering", every: 7, assignee: e3, nextDue: 2, history: 2 });
  addSchedule({ area: A.april9, type: "watering", every: 2, assignee: e4, nextDue: 0, status: "in_progress", history: 3 });
  addSchedule({ area: A.saburtalo, type: "watering", every: 4, assignee: e5, nextDue: 1, history: 1 });
  addSchedule({ area: A.mtatsminda, type: "watering", every: 3, assignee: e3, nextDue: -3, priority: "high", history: 2, notes: "ფერდობზე — გამოიყენეთ შლანგი ზედა ონკანიდან" });
  addSchedule({ area: A.aghmashenebeli, type: "inspection", every: 7, assignee: e2, nextDue: 4, priority: "low", history: 2 });
  addSchedule({ area: A.rustaveli, type: "inspection", every: 14, assignee: e4, nextDue: 6, priority: "low", history: 1 });
  addSchedule({ area: A.dighomi, type: "watering", every: 2, assignee: e5, nextDue: 0, priority: "high", history: 2, notes: "ახალი ნერგები — თითოეულს 20 ლ" });
  addSchedule({ area: A.april9, type: "fertilizing", every: 30, assignee: e4, nextDue: 9, history: 1, notes: "ვარდების კვალი" });
  addSchedule({ area: A.vake, type: "pruning", every: 365, assignee: e1, nextDue: 40, active: false, history: 0, notes: "ზამთრის გასხვლა — შეჩერებულია გაზაფხულამდე" });
  const vakeDamaged = plantsIn(A.vake, "damaged");
  const mtaDamaged = plantsIn(A.mtatsminda, "damaged");
  const sprayed = [vakeDamaged[0], mtaDamaged[0]].filter(Boolean);
  if (sprayed[0]) addSchedule({ area: A.vake, plant: sprayed[0], type: "spraying", every: 30, assignee: e1, nextDue: 5, history: 1 });
  if (sprayed[1]) addSchedule({ area: A.mtatsminda, plant: sprayed[1], type: "spraying", every: 30, assignee: e4, nextDue: -2, priority: "high", history: 1 });

  // damaged plants → corrective work in every status (two left unassigned)
  let unassignedLeft = 2;
  for (const p of plants.filter((x) => x.health === "damaged" && !sprayed.includes(x))) {
    const a = areaOf(p);
    const type = pick<TaskType>(["pruning", "pruning", "spraying", "inspection"]);
    const r = rand();
    const assignee = unassignedLeft > 0 && r < 0.2 ? (unassignedLeft--, null) : workerFor(a);
    addTask({ type, area: a, plant: p, assignee, priority: pick<Priority>(["medium", "high", "high"]), due: at(int(-4, 6)), status: assignee && r > 0.7 ? "in_progress" : "pending", notes: rand() < 0.4 ? "ტოტები ტროტუარზეა — სამუშაოს დროს შემოღობეთ ადგილი" : undefined });
  }
  // dried plants → replacement (one in progress; unmanaged area left unassigned)
  plants.filter((x) => x.health === "dried_out").forEach((p, i) => {
    const a = areaOf(p);
    addTask({ type: "replacement", area: a, plant: p, assignee: a === A.dighomi ? null : workerFor(a), priority: "high", due: at(int(1, 10)), status: i === 0 ? "in_progress" : "pending", notes: "ამოიღეთ გამხმარი ხე და დარგეთ იგივე სახეობის ნერგი" });
  });
  addTask({ type: "fertilizing", area: A.dighomi, assignee: null, createdBy: admin, priority: "medium", due: at(3), notes: "ყველა ახალ ნერგს — ფესვის გამამხნევებელი სასუქი" });
  addTask({ type: "inspection", area: A.saburtalo, assignee: e5, priority: "low", due: at(12), notes: "მაცხოვრებლების თხოვნა — ბავშვთა მოედანთან ხეების შემოწმება" });
  // managers also do field work themselves (fills their "my tasks")
  const m1Task = addTask({ type: "inspection", area: A.vake, assignee: m1, createdBy: admin, priority: "medium", due: at(1), title: "სეზონური შემოწმება — ვაკის პარკი", notes: "ადმინისტრაციასთან ერთად: ისტორიული ხეების მდგომარეობის შეფასება" });
  addTask({ type: "inspection", area: A.aghmashenebeli, assignee: m1, createdBy: admin, priority: "low", due: at(-6), status: "completed", title: "ქუჩის ხეების აღწერა — აღმაშენებლის გამზირი" });
  const m2Task = addTask({ type: "inspection", area: A.mtatsminda, assignee: m2, createdBy: admin, priority: "high", due: at(-1), title: "ფერდობის ხეების უსაფრთხოების შემოწმება", notes: "ქარიშხლის შემდეგ — შეამოწმეთ დახრილი ფიჭვები" });

  // completed history across the last month (incl. replacements → newly planted)
  const managed = areas.filter((a) => a.managerIds.length);
  for (let i = 0; i < 18; i++) {
    const a = pick(managed);
    const p = pick(plantsIn(a).filter((x) => x.health === "healthy"));
    addTask({ type: pick<TaskType>(["pruning", "spraying", "fertilizing", "inspection", "pruning"]), area: a, plant: p, assignee: workerFor(a), priority: pick<Priority>(["low", "medium", "medium", "high"]), due: at(-int(1, 30)), status: "completed" });
  }
  for (const p of plants.filter((x) => x.health === "newly_planted" && !areaOf(x).name.startsWith("დიღმის")).slice(0, 4)) {
    const a = areaOf(p);
    const t = addTask({ type: "replacement", area: a, plant: p, assignee: workerFor(a), priority: "high", due: at(-int(6, 25)), status: "completed" });
    p.plantedAt = t.completedAt!;
    logs.push({ plantId: p._id, status: "newly_planted", previousStatus: "dried_out", note: "ჩანაცვლებულია დავალების ფარგლებში", photoId: t.photoIds[0], userId: t.assigneeId!, taskId: t._id, createdAt: t.completedAt! });
  }

  // ── issues ──────────────────────────────────────────────────────────
  type IssueSeed = { _id: ObjectId; areaId: ObjectId; plantId: ObjectId | null; reportedBy: ObjectId; description: string; photoIds: ObjectId[]; status: "open" | "resolved"; taskId: ObjectId | null; resolvedAt?: Date; resolvedBy?: ObjectId; resolutionNote?: string; createdAt: Date };
  const issues: IssueSeed[] = [];
  const issue = (o: { area: AreaSeed; plant?: PlantSeed; by: UserSeed; text: string; scene?: PhotoScene; days: number }): IssueSeed => {
    const when = at(-o.days);
    const i: IssueSeed = { _id: new ObjectId(), areaId: o.area._id, plantId: o.plant?._id ?? null, reportedBy: o.by._id, description: o.text, photoIds: o.scene ? [photo(o.scene, o.by._id, when)] : [], status: "open", taskId: null, createdAt: when };
    issues.push(i);
    return i;
  };
  const vakeIssuePlant = vakeDamaged[1] ?? vakeDamaged[0];
  const iBranch = issue({ area: A.vake, plant: vakeIssuePlant, by: e1, text: "ტოტი გადმოკიდებულია ტროტუარზე, საფრთხეს უქმნის ფეხით მოსიარულეებს.", scene: "damaged", days: 1 });
  const iPipe = issue({ area: A.mziuri, by: e2, text: "სარწყავი სისტემის მილი დაზიანებულია ჩრდილოეთ შესასვლელთან — წყალი იღვრება ბილიკზე.", scene: "pipe", days: 2 });
  const rustaveliDried = plantsIn(A.rustaveli, "dried_out")[0] ?? plantsIn(A.rustaveli)[0];
  issue({ area: A.rustaveli, plant: rustaveliDried, by: e3, text: "ხე სრულად გამხმარია და გაჩერებასთან ახლოს დგას — შეიძლება წაიქცეს.", days: 3 });
  const iDighomi = issue({ area: A.dighomi, by: e5, text: "ახალი ნერგები გადაქელილია, საჭიროა დამცავი ღობე ან ძელები.", scene: "sapling", days: 4 });
  const iPest = issue({ area: A.vake, plant: plantsIn(A.vake, "healthy")[2], by: e1, text: "ფოთლებზე მავნებელი (ბუგრი) შევნიშნე, გავრცელდა მეზობელ ხეებზეც.", scene: "tree", days: 15 });
  const iBushes = issue({ area: A.saburtalo, by: e5, text: "ბზის ბუჩქები ბილიკზეა გადაზრდილი, გავლა ჭირს.", days: 10 });
  // pipe issue → task in progress
  const pipeTask = addTask({ type: "inspection", area: A.mziuri, assignee: e2, priority: "high", due: at(0), status: "in_progress", issueId: iPipe._id, title: "სარწყავი მილის შეკეთება — მზიურის პარკი", notes: iPipe.description });
  iPipe.taskId = pipeTask._id;
  // pest issue → spraying done → resolved automatically
  const pestTask = addTask({ type: "spraying", area: A.vake, plant: plants.find((p) => p._id.equals(iPest.plantId!)), assignee: e1, priority: "high", due: at(-12), status: "completed", issueId: iPest._id, notes: iPest.description });
  Object.assign(iPest, { taskId: pestTask._id, status: "resolved", resolvedAt: pestTask.completedAt, resolvedBy: e1._id });
  // bushes → resolved by manager without a task
  Object.assign(iBushes, { status: "resolved", resolvedAt: at(-8), resolvedBy: m1._id, resolutionNote: "გაისხლა ეზოს მოვლის ფარგლებში" });

  // ── maintenance dates ───────────────────────────────────────────────
  for (const p of plants) {
    const relevant = tasks.filter((t) => t.plantId?.equals(p._id) || (t.targetType === "area" && t.areaId.equals(p.areaId)));
    const open = relevant.filter((t) => t.status !== "completed").map((t) => t.dueDate.getTime());
    const done = relevant.filter((t) => t.completedAt).map((t) => t.completedAt!.getTime());
    p.nextMaintenanceAt = open.length ? new Date(Math.min(...open)) : null;
    p.lastMaintenanceAt = done.length ? new Date(Math.max(...done)) : null;
  }

  // ── notifications (read + unread) ───────────────────────────────────
  type NotifSeed = { userId: ObjectId; title: string; body?: string; link?: string; read: boolean; createdAt: Date };
  const notifs: NotifSeed[] = [];
  const notif = (u: UserSeed, title: string, body: string, link: string | undefined, read: boolean, when: Date) => notifs.push({ userId: u._id, title, body, link, read, createdAt: when });
  for (const e of [e1, e2, e3, e4, e5]) {
    notif(e, "კეთილი იყოს თქვენი მობრძანება!", "იხილეთ თქვენი დავალებები განყოფილებაში „ჩემი დავალებები“.", "/my-tasks", true, at(-60));
    const open = tasks.filter((t) => t.assigneeId?.equals(e._id) && t.status !== "completed").slice(0, 2);
    open.forEach((t, i) => notif(e, "ახალი დავალება", t.title, `/tasks/${t._id}`, i > 0, new Date(t.createdAt)));
  }
  notif(e1, "პრობლემა მოგვარდა", iPest.description.slice(0, 80), "/issues", true, iPest.resolvedAt ?? at(-12));
  notif(e5, "პრობლემა მოგვარდა", iBushes.description.slice(0, 80), "/issues", false, at(-8));
  for (const [m, mine] of [[m1, managed.filter((a) => a.managerIds.some((x) => x.equals(m1._id)))], [m2, managed.filter((a) => a.managerIds.some((x) => x.equals(m2._id)))]] as const) {
    notif(m, "ახალი ტერიტორია", `თქვენ დაგენიშნათ: ${mine.map((a) => a.name).join(", ")}`, `/areas/${mine[0]._id}`, true, at(-80));
    tasks.filter((t) => t.status === "completed" && mine.some((a) => a._id.equals(t.areaId))).sort((x, y) => +y.completedAt! - +x.completedAt!).slice(0, 3)
      .forEach((t, i) => notif(m, "დავალება დასრულდა", `${t.title} — ${users.find((u) => u._id.equals(t.completedBy!))?.name}`, `/tasks/${t._id}`, i > 0, t.completedAt!));
    const dmg = logs.filter((l) => (l.status === "damaged" || l.status === "dried_out") && plants.some((p) => p._id.equals(l.plantId) && mine.some((a) => a._id.equals(p.areaId))) && l.createdAt > at(-12)).slice(0, 2);
    dmg.forEach((l) => {
      const p = plants.find((x) => x._id.equals(l.plantId))!;
      notif(m, `მცენარე ${p.tagId}: ${l.status === "damaged" ? "დაზიანებული" : "გამხმარი"}`, `${users.find((u) => u._id.equals(l.userId))?.name} — ${l.note}`, `/plants/${p._id}`, false, l.createdAt);
    });
  }
  notif(m1, "ახალი დავალება", m1Task.title, `/tasks/${m1Task._id}`, false, at(-1));
  notif(m2, "ახალი დავალება", m2Task.title, `/tasks/${m2Task._id}`, false, at(-2));
  notif(m1, "ახალი პრობლემა", `${A.vake.name}: ${iBranch.description.slice(0, 60)}`, `/issues?focus=${iBranch._id}`, false, iBranch.createdAt);
  notif(m1, "ახალი პრობლემა", `${A.mziuri.name}: ${iPipe.description.slice(0, 60)}`, `/issues?focus=${iPipe._id}`, true, iPipe.createdAt);
  notif(admin, "ახალი პრობლემა", `${A.dighomi.name}: ${iDighomi.description.slice(0, 60)}`, `/issues?focus=${iDighomi._id}`, false, iDighomi.createdAt);
  notif(admin, "ახალი პრობლემა", `${A.vake.name}: ${iBranch.description.slice(0, 60)}`, `/issues?focus=${iBranch._id}`, true, iBranch.createdAt);
  const adminDried = plants.find((p) => p.health === "dried_out" && p.areaId.equals(A.dighomi._id));
  if (adminDried) notif(admin, `მცენარე ${adminDried.tagId}: გამხმარი`, `${e5.name} — ნერგი არ გაიხარა`, `/plants/${adminDried._id}`, false, at(-2));

  // ── pending invites ─────────────────────────────────────────────────
  const invites = [
    { _id: new ObjectId(), email: "new.gardener@demo.ge", name: "ახალი მებაღე", role: "employee", managerId: m1._id, token: randomBytes(24).toString("base64url"), expiresAt: at(5), usedAt: null, createdBy: admin._id, createdAt: at(-2) },
    { _id: new ObjectId(), email: "dighomi.manager@demo.ge", name: "", role: "manager", managerId: null, token: randomBytes(24).toString("base64url"), expiresAt: at(6), usedAt: null, createdBy: admin._id, createdAt: at(-1) },
  ];

  // ── write everything (bulk; photos first so ids never dangle) ───────
  await savePhotosBulk(photoQueue);
  await db.collection("users").insertMany(users);
  await db.collection("species").insertMany(species);
  await db.collection("areas").insertMany(areas);
  await db.collection("plants").insertMany(plants);
  await db.collection("healthLogs").insertMany(logs);
  await db.collection("schedules").insertMany(schedules);
  await db.collection("tasks").insertMany(tasks);
  await db.collection("issues").insertMany(issues);
  await db.collection("notifications").insertMany(notifs);
  await db.collection("invites").insertMany(invites);
  await db.collection("counters").insertMany([{ _id: "area", seq: areaSeq }, { _id: "plant", seq: plantSeq }] as never[]);

  return {
    users: users.map((u) => ({ role: u.active ? u.role : `${u.role} (inactive)`, email: u.email })),
    species: species.length,
    areas: areas.length,
    plants: plants.length,
    tasks: tasks.length,
    schedules: schedules.length,
    issues: issues.length,
    photos: photoQueue.length,
  };
}
