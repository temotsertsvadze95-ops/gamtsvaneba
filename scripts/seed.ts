/**
 * Demo data seeder (Georgian). Works with every store (see src/lib/db.ts):
 *   - MONGODB_URI set              → MongoDB / Atlas
 *   - KV_REST_API_URL/TOKEN set    → Upstash Redis (e.g. the one your Vercel project uses)
 *   - neither                      → local file store in .data/
 *
 *   npm run seed            → refuses if the database already has users
 *   npm run seed -- --reset → DROPS all app collections + photos first
 */
import "./load-env";
import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs";
import { addDays, subDays } from "date-fns";
import { closeDb, getDb, storeKind } from "@/lib/db";
import { clearPhotos, savePhoto } from "@/lib/photo-store";
import { samplePhoto } from "./sample-photo";

const RESET = process.argv.includes("--reset");
const PASSWORD = "Demo12345";

const COLLECTIONS = ["users", "sessions", "invites", "areas", "plants", "species", "tasks", "schedules", "healthLogs", "issues", "notifications", "counters"];

const rnd = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const jitter = (v: number, d = 0.0015) => +(v + (Math.random() - 0.5) * d).toFixed(6);

async function main() {
  console.log(`Seeding ${{ local: "LOCAL file store (.data/)", redis: "Upstash Redis", mongodb: "MongoDB" }[storeKind()]}…`);
  const db = await getDb();

  if (RESET) {
    for (const c of COLLECTIONS) await db.collection(c).drop().catch(() => {});
    await clearPhotos();
    console.log("✓ collections dropped");
  } else if (await db.collection("users").countDocuments()) {
    console.error("Database already has users. Run with --reset to wipe and reseed.");
    process.exit(1);
  }

  const now = new Date();
  const hash = await bcrypt.hash(PASSWORD, 10);
  let photoN = 0;
  const photo = async (uploadedBy: ObjectId) =>
    savePhoto(samplePhoto(photoN++), { filename: `demo-${photoN}.png`, contentType: "image/png", metadata: { uploadedBy, demo: true } });

  // ── Users ─────────────────────────────────────────────
  const admin = { _id: new ObjectId(), name: "ნინო ბერიძე", email: "admin@demo.ge", role: "admin" };
  const m1 = { _id: new ObjectId(), name: "გიორგი კაპანაძე", email: "manager1@demo.ge", role: "manager" };
  const m2 = { _id: new ObjectId(), name: "თამარ ლომიძე", email: "manager2@demo.ge", role: "manager" };
  const emps = [
    { name: "ლევან მაისურაძე", email: "employee1@demo.ge", managerId: m1._id },
    { name: "ანა ჯაფარიძე", email: "employee2@demo.ge", managerId: m1._id },
    { name: "დავით გელაშვილი", email: "employee3@demo.ge", managerId: m2._id },
    { name: "მარიამ ხუციშვილი", email: "employee4@demo.ge", managerId: m2._id },
  ].map((e) => ({ _id: new ObjectId(), role: "employee", ...e }));
  const allUsers = [admin, m1, m2, ...emps];
  await db.collection("users").insertMany(
    allUsers.map((u) => ({ managerId: null, ...u, passwordHash: hash, active: true, createdAt: now }))
  );

  // ── Species catalog ──────────────────────────────────
  const speciesData = [
    ["ცაცხვი", "Tilia cordata", "tree", 10, 60, 120, 365, 30],
    ["ჭადარი", "Platanus orientalis", "tree", 10, 60, 180, 365, 30],
    ["ცხენის წაბლი", "Aesculus hippocastanum", "tree", 10, 30, 180, 365, 30],
    ["კვიპაროსი", "Cupressus sempervirens", "tree", 14, 90, 180, 180, 60],
    ["ნეკერჩხალი", "Acer platanoides", "tree", 10, 60, 180, 365, 30],
    ["აკაცია", "Robinia pseudoacacia", "tree", 14, 90, 180, 365, 60],
    ["ბზა", "Buxus sempervirens", "shrub", 7, 30, 60, 60, 30],
    ["ვარდი", "Rosa", "flower", 3, 14, 30, 90, 14],
    ["გაზონი", "Poa pratensis", "grass", 2, null, 30, 14, 14],
  ] as const;
  const species = speciesData.map(([name, latinName, kind, w, s, f, p, i]) => ({
    _id: new ObjectId(), name, latinName, kind, wateringDays: w, sprayingDays: s, fertilizingDays: f, pruningDays: p, inspectionDays: i, createdAt: now,
  }));
  await db.collection("species").insertMany(species);
  const trees = species.filter((s) => s.kind === "tree");

  // ── Areas (Tbilisi) ──────────────────────────────────
  const areaData = [
    ["ვაკის პარკი", "park", "ჭავჭავაძის გამზ. 72", 41.7065, 44.7509, [m1._id], 210000],
    ["მზიურის პარკი", "park", "ჭავჭავაძის გამზ./ მზიური", 41.7092, 44.7665, [m1._id], 60000],
    ["რუსთაველის გამზირი", "street", "რუსთაველის გამზ.", 41.6994, 44.7973, [m2._id], null],
    ["9 აპრილის ბაღი", "square", "რუსთაველის გამზ. 14", 41.6973, 44.7998, [m2._id], 15000],
    ["საბურთალოს ეზო #12", "courtyard", "ვაჟა-ფშაველას გამზ. 12", 41.7248, 44.7562, [m1._id, m2._id], 2500],
  ] as const;
  const areas = areaData.map(([name, type, address, lat, lng, managerIds, sizeSqm], i) => ({
    _id: new ObjectId(), code: `A-${String(i + 1).padStart(3, "0")}`, name, type, address, location: { lat, lng },
    description: "", sizeSqm, managerIds: [...managerIds], createdBy: admin._id, createdAt: now,
  }));
  await db.collection("areas").insertMany(areas);

  // ── Plants ───────────────────────────────────────────
  const healthPool = ["healthy", "healthy", "healthy", "healthy", "healthy", "newly_planted", "damaged", "dried_out"] as const;
  let seq = 0;
  const plants: Record<string, unknown>[] = [];
  const logs: Record<string, unknown>[] = [];
  for (const a of areas) {
    const n = a.type === "courtyard" ? 6 : a.type === "street" ? 18 : 14;
    for (let k = 0; k < n; k++) {
      const sp = a.type === "square" && k % 3 === 0 ? rnd(species.filter((s) => s.kind !== "tree")) : rnd(trees);
      const health = rnd(healthPool);
      const plantedAt = health === "newly_planted" ? subDays(now, 10 + Math.floor(Math.random() * 60)) : subDays(now, 365 * (2 + Math.floor(Math.random() * 25)));
      const p = {
        _id: new ObjectId(), tagId: `T-${String(++seq).padStart(5, "0")}`, areaId: a._id, speciesId: sp._id,
        plantedAt, health, location: { lat: jitter(a.location.lat), lng: jitter(a.location.lng) }, notes: "",
        lastMaintenanceAt: subDays(now, Math.floor(Math.random() * 20)), nextMaintenanceAt: null as Date | null,
        createdBy: admin._id, createdAt: now,
      };
      plants.push(p);
      logs.push({ plantId: p._id, status: health, note: "რეგისტრაცია", userId: admin._id, createdAt: subDays(now, 30) });
      if (health === "damaged" || health === "dried_out") {
        logs.push({ plantId: p._id, status: health, previousStatus: "healthy", note: health === "damaged" ? "მოტეხილი ტოტი ქარის შემდეგ" : "ფოთლები სრულად გამხმარია", userId: rnd(emps)._id, createdAt: subDays(now, 3) });
      }
    }
  }
  await db.collection("plants").insertMany(plants);
  await db.collection("healthLogs").insertMany(logs);
  await db.collection("counters").insertMany([{ _id: "area", seq: areas.length }, { _id: "plant", seq }] as never[]);

  // ── Schedules + tasks ────────────────────────────────
  const empOf = (mgr: ObjectId) => emps.filter((e) => e.managerId.equals(mgr));
  const tasks: Record<string, unknown>[] = [];
  const schedules: Record<string, unknown>[] = [];
  const typeLabel: Record<string, string> = { watering: "მორწყვა", spraying: "შეწამვლა", fertilizing: "განოყიერება", pruning: "გასხვლა", replacement: "ჩანაცვლება", inspection: "დათვალიერება" };

  for (const a of areas) {
    const mgr = a.managerIds[0];
    const team = empOf(mgr);
    // area-wide watering schedule
    const sched = {
      _id: new ObjectId(), targetType: "area", areaId: a._id, plantId: null, taskType: "watering", intervalDays: a.type === "street" ? 7 : 3,
      assigneeId: team[0]._id, priority: "medium", nextDueAt: addDays(now, Math.floor(Math.random() * 3) - 1), active: true, createdBy: mgr, createdAt: now,
    };
    schedules.push(sched);
    tasks.push({
      _id: new ObjectId(), title: `მორწყვა — ${a.name}`, type: "watering", targetType: "area", areaId: a._id, plantId: null, assigneeId: sched.assigneeId,
      createdBy: mgr, priority: "medium", dueDate: sched.nextDueAt, status: "pending", scheduleId: sched._id, issueId: null, photoIds: [], createdAt: now,
    });
    // individual plant tasks
    const areaPlants = plants.filter((p) => (p.areaId as ObjectId).equals(a._id));
    for (const p of areaPlants) {
      if (p.health === "dried_out") {
        tasks.push({
          _id: new ObjectId(), title: `ჩანაცვლება — ${p.tagId}`, type: "replacement", targetType: "plant", areaId: a._id, plantId: p._id,
          assigneeId: rnd(team)._id, createdBy: mgr, priority: "high", dueDate: addDays(now, 5), status: "pending", photoIds: [], createdAt: now,
          notes: "ამოიღეთ გამხმარი ხე და დარგეთ იმავე სახეობის ნერგი.",
        });
      } else if (p.health === "damaged") {
        const type = rnd(["pruning", "spraying", "inspection"] as const);
        tasks.push({
          _id: new ObjectId(), title: `${typeLabel[type]} — ${p.tagId}`, type, targetType: "plant", areaId: a._id, plantId: p._id,
          assigneeId: rnd(team)._id, createdBy: mgr, priority: rnd(["medium", "high"] as const), dueDate: addDays(now, Math.floor(Math.random() * 6) - 3),
          status: rnd(["pending", "in_progress"] as const), photoIds: [], createdAt: now,
        });
      }
    }
    // a few completed tasks for history
    for (let k = 0; k < 2; k++) {
      const p = rnd(areaPlants);
      const done = subDays(now, 1 + k * 3);
      tasks.push({
        _id: new ObjectId(), title: `დათვალიერება — ${p.tagId}`, type: "inspection", targetType: "plant", areaId: a._id, plantId: p._id,
        assigneeId: team[0]._id, createdBy: mgr, priority: "low", dueDate: done, status: "completed", startedAt: done, completedAt: done,
        completionNote: "ვიზუალური შემოწმება ჩატარდა, პრობლემა არ გამოვლინდა.", completedBy: team[0]._id, photoIds: [await photo(team[0]._id)], createdAt: subDays(done, 2),
      });
    }
  }
  await db.collection("schedules").insertMany(schedules);
  await db.collection("tasks").insertMany(tasks);

  // nextMaintenanceAt = earliest open task for plant or its area
  for (const p of plants) {
    const open = tasks.filter((t) => t.status !== "completed" && ((t.plantId as ObjectId | null)?.equals(p._id as ObjectId) || (t.targetType === "area" && (t.areaId as ObjectId).equals(p.areaId as ObjectId))));
    const next = open.map((t) => t.dueDate as Date).sort((x, y) => +x - +y)[0] ?? null;
    await db.collection("plants").updateOne({ _id: p._id as ObjectId }, { $set: { nextMaintenanceAt: next } });
  }

  // ── Issues + notifications ───────────────────────────
  const damaged = plants.filter((p) => p.health === "damaged").slice(0, 2);
  await db.collection("issues").insertMany([
    ...(await Promise.all(damaged.map(async (p) => ({ _id: new ObjectId(), areaId: p.areaId, plantId: p._id, reportedBy: emps[0]._id, description: "ტოტი გადმოკიდებულია ტროტუარზე, საფრთხეს უქმნის ფეხით მოსიარულეებს.", photoIds: [await photo(emps[0]._id)], status: "open", taskId: null, createdAt: subDays(now, 1) })))),
    { _id: new ObjectId(), areaId: areas[1]._id, plantId: null, reportedBy: emps[1]._id, description: "სარწყავი სისტემის მილი დაზიანებულია ჩრდილოეთ შესასვლელთან.", photoIds: [], status: "open", taskId: null, createdAt: subDays(now, 2) },
  ]);
  await db.collection("notifications").insertMany(
    emps.map((e) => ({ userId: e._id, title: "კეთილი იყოს თქვენი მობრძანება!", body: "იხილეთ თქვენი დავალებები განყოფილებაში „ჩემი დავალებები“.", link: "/my-tasks", read: false, createdAt: now }))
  );

  console.log(`✓ seeded: ${allUsers.length} users, ${species.length} species, ${areas.length} areas, ${plants.length} plants, ${tasks.length} tasks, ${schedules.length} schedules`);
  console.log(`\nDemo logins (password: ${PASSWORD}):`);
  for (const u of allUsers) console.log(`  ${u.role.padEnd(9)} ${u.email}`);
  console.log(`  + ${photoN} sample photos`);
  await closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
