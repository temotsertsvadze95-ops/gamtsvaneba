/**
 * End-to-end API test: drives the running app over HTTP as admin, manager and employee.
 *
 *   npm run seed -- --reset      # fresh demo data
 *   npm run dev                  # or: npm run build && npm start
 *   npm run test:e2e             # BASE_URL defaults to http://localhost:3000
 *
 * Works against either data store. It CREATES data (an area, plant, users, tasks…),
 * so run it on demo data, not production.
 */
import zlib from "node:zlib";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const PASSWORD = "Demo12345";
const stamp = Date.now().toString(36);
let passed = 0;
let failed = 0;

function check(name, cond, extra) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name}${extra !== undefined ? ` → ${typeof extra === "string" ? extra : JSON.stringify(extra).slice(0, 300)}` : ""}`);
  }
}
const section = (t) => console.log(`\n▸ ${t}`);

class Client {
  constructor(name) {
    this.name = name;
    this.cookies = new Map();
  }
  cookieHeader() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  store(res) {
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair] = c.split(";");
      const i = pair.indexOf("=");
      const k = pair.slice(0, i);
      const v = pair.slice(i + 1);
      if (v === "" || /max-age=0/i.test(c)) this.cookies.delete(k);
      else this.cookies.set(k, v);
    }
  }
  async req(method, path, body, { form } = {}) {
    const headers = { cookie: this.cookieHeader() };
    let payload;
    if (form) payload = form;
    else if (body !== undefined) {
      headers["content-type"] = "application/json";
      payload = JSON.stringify(body);
    }
    const res = await fetch(BASE + path, { method, headers, body: payload, redirect: "manual" });
    this.store(res);
    const ct = res.headers.get("content-type") || "";
    const data = ct.includes("json") ? await res.json() : ct.startsWith("image/") ? Buffer.from(await res.arrayBuffer()) : await res.text();
    return { status: res.status, data, headers: res.headers };
  }
  get(p) { return this.req("GET", p); }
  post(p, b) { return this.req("POST", p, b ?? {}); }
  patch(p, b) { return this.req("PATCH", p, b); }
  del(p) { return this.req("DELETE", p); }
  async login(email, password = PASSWORD) {
    return this.post("/api/auth/login", { email, password });
  }
}

/** Small valid PNG to upload as "photo proof" */
function png(color = [40, 140, 60], w = 32, h = 24) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(color, y * (w * 3 + 1) + 1 + x * 3);
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
async function upload(client, bytes = png()) {
  const fd = new FormData();
  fd.append("file", new Blob([bytes], { type: "image/png" }), "proof.png");
  return client.req("POST", "/api/photos", undefined, { form: fd });
}

async function main() {
  console.log(`E2E against ${BASE}`);
  const admin = new Client("admin");
  const mgr = new Client("manager1");
  const mgr2 = new Client("manager2");
  const emp = new Client("employee-new");
  const anon = new Client("anon");

  section("Auth basics");
  check("unauthenticated API → 401", (await anon.get("/api/tasks")).status === 401);
  check("page without session → redirect", [307, 308].includes((await anon.get("/")).status));
  check("setup already done", (await anon.get("/api/auth/setup-status")).data.needsSetup === false);
  check("public sign-up without invite → 403", (await anon.post("/api/auth/signup", { name: "X Y", email: `x${stamp}@demo.ge`, password: "Password1" })).status === 403);
  check("wrong password → 401", (await anon.login("admin@demo.ge", "nope")).status === 401);
  let r = await admin.login("admin@demo.ge");
  check("admin login", r.status === 200 && r.data.user.role === "admin", r.data);
  check("access + refresh cookies set", admin.cookies.has("gm_access") && admin.cookies.has("gm_refresh"));
  r = await admin.get("/api/auth/me");
  check("/me returns admin", r.data.user?.email === "admin@demo.ge");

  section("Admin: catalog, areas, plants");
  r = await admin.get("/api/dashboard");
  check("dashboard stats", r.status === 200 && r.data.plantCount > 0, r.data);
  r = await admin.post("/api/species", { name: `ტესტ-სახეობა-${stamp}`, kind: "tree", wateringDays: 2 });
  check("create species", r.status === 201, r.data);
  const speciesId = r.data.species?._id;
  check("duplicate species name → 409", (await admin.post("/api/species", { name: `ტესტ-სახეობა-${stamp}`, kind: "tree" })).status === 409);
  const managers = (await admin.get("/api/users?role=manager")).data.users;
  const m1 = managers.find((u) => u.email === "manager1@demo.ge");
  r = await admin.post("/api/areas", { name: `ტესტ პარკი ${stamp}`, type: "park", address: "თბილისი", location: { lat: 41.71, lng: 44.79 }, managerIds: [m1._id] });
  check("create area with manager", r.status === 201 && /^A-\d{3}$/.test(r.data.area.code), r.data);
  const areaId = r.data.area._id;
  r = await admin.post("/api/plants", { areaId, speciesId, health: "newly_planted", plantedAt: "2026-11-01", location: { lat: 41.7101, lng: 44.7902 } });
  check("register plant → auto tag ID", r.status === 201 && /^T-\d{5}$/.test(r.data.plant.tagId), r.data);
  const plantId = r.data.plant._id;
  const tagId = r.data.plant.tagId;
  r = await admin.get(`/api/plants/${tagId}`);
  check("QR lookup by tag ID", r.status === 200 && r.data.plant._id === plantId);
  check("plant has initial health log", r.data.healthLogs?.length === 1);
  r = await admin.get(`/api/plants?areaId=${areaId}&health=newly_planted`);
  check("filter plants by area + health", r.data.total === 1);
  r = await admin.get(`/api/areas?q=${encodeURIComponent(stamp)}`);
  check("area search shows plant count", r.data.areas?.[0]?.plantCount === 1, r.data);

  section("Admin: invite → employee sign-up");
  r = await admin.post("/api/invites", { email: `emp-${stamp}@demo.ge`, name: "ტესტ თანამშრომელი", role: "employee", managerId: m1._id });
  check("create invite", r.status === 201 && r.data.invite.token, r.data);
  const token = r.data.invite.token;
  check("invite info is public", (await anon.get(`/api/auth/invite?token=${token}`)).data.email === `emp-${stamp}@demo.ge`);
  check("invite email must match", (await anon.post("/api/auth/signup", { name: "X Y", email: `other-${stamp}@demo.ge`, password: PASSWORD, inviteToken: token })).status === 400);
  r = await emp.post("/api/auth/signup", { name: "ტესტ თანამშრომელი", email: `emp-${stamp}@demo.ge`, password: PASSWORD, inviteToken: token });
  check("sign up with invite", r.status === 201 && r.data.user.role === "employee" && r.data.user.managerId === m1._id, r.data);
  const empId = r.data.user._id;
  check("invite cannot be reused", (await anon.post("/api/auth/signup", { name: "X Y", email: `emp-${stamp}@demo.ge`, password: PASSWORD, inviteToken: token })).status !== 201);

  section("Manager: scope + assignment");
  check("manager1 login", (await mgr.login("manager1@demo.ge")).status === 200);
  r = await mgr.get("/api/areas");
  check("manager sees only assigned areas", r.data.areas.every((a) => a.managerIds.includes(m1._id)) && r.data.areas.some((a) => a._id === areaId), r.data.areas.map((a) => a.name));
  const users = (await mgr.get("/api/users")).data.users;
  check("manager sees self + own team only", users.every((u) => u._id === m1._id || u.managerId === m1._id), users.map((u) => u.email));
  const otherEmp = (await admin.get("/api/users?role=employee")).data.users.find((u) => u.managerId && u.managerId !== m1._id);
  r = await mgr.post("/api/tasks", { type: "watering", targetType: "plant", plantId, assigneeId: otherEmp._id, dueDate: new Date().toISOString(), priority: "high" });
  check("cannot assign another manager's employee → 403", r.status === 403, r.data);
  const foreignArea = (await admin.get("/api/areas")).data.areas.find((a) => !a.managerIds.includes(m1._id));
  check("cannot create task in unassigned area → 403", (await mgr.post("/api/tasks", { type: "watering", targetType: "area", areaId: foreignArea._id, dueDate: new Date().toISOString() })).status === 403);
  r = await mgr.post("/api/tasks", { type: "pruning", targetType: "plant", plantId, assigneeId: empId, dueDate: new Date(Date.now() - 2 * 864e5).toISOString(), priority: "high", notes: "მოჭერით გამხმარი ტოტები" });
  check("create plant task for own employee", r.status === 201 && r.data.task.title.includes(tagId), r.data);
  const pruneTaskId = r.data.task._id;
  r = await mgr.post("/api/schedules", { targetType: "area", areaId, taskType: "watering", intervalDays: 2, assigneeId: empId, priority: "medium", firstDueAt: new Date().toISOString() });
  check("create recurring schedule (every 2 days)", r.status === 201, r.data);
  const scheduleId = r.data.schedule._id;
  r = await mgr.get(`/api/tasks?areaId=${areaId}&status=open`);
  const schedTask = r.data.tasks.find((t) => t.scheduleId === scheduleId);
  check("schedule created its first task", !!schedTask);
  r = await mgr.get(`/api/plants/${plantId}`);
  check("plant next maintenance = earliest open task", r.data.plant.nextMaintenanceAt && new Date(r.data.plant.nextMaintenanceAt) < new Date(), r.data.plant);

  section("Employee: field workflow");
  check("employee login", (await emp.login(`emp-${stamp}@demo.ge`)).status === 200);
  r = await emp.get("/api/notifications");
  check("employee notified about assignments", r.data.unread >= 2, r.data.unread);
  r = await emp.get("/api/tasks?mine=1&status=open");
  check("my tasks lists both", r.data.tasks.length === 2, r.data.tasks.map((t) => t.title));
  r = await emp.get(`/api/tasks?assigneeId=${otherEmp._id}`);
  check("query params can't widen scope", r.data.tasks.every((t) => t.assigneeId === empId));
  r = await emp.get("/api/dashboard");
  check("employee dashboard: 1 overdue", r.data.tasks?.overdue === 1, r.data);
  check("employee cannot create tasks → 403", (await emp.post("/api/tasks", { type: "watering", targetType: "area", areaId, dueDate: new Date().toISOString() })).status === 403);
  check("employee cannot edit areas → 403", (await emp.patch(`/api/areas/${areaId}`, { name: "hack" })).status === 403);
  r = await emp.get(`/api/plants/${tagId}`);
  check("scan → plant shows required actions", r.status === 200 && r.data.openTasks.length === 2);

  r = await emp.post(`/api/tasks/${pruneTaskId}/status`, { status: "in_progress" });
  check("start task → in progress", r.data.task?.status === "in_progress", r.data);
  r = await emp.post(`/api/tasks/${pruneTaskId}/status`, { status: "completed", note: "გაკეთდა" });
  check("complete WITHOUT photo is rejected", r.status === 400, r.data);
  const photoBytes = png([200, 60, 60]);
  r = await upload(emp, photoBytes);
  check("upload photo", r.status === 201 && r.data.photoId, r.data);
  const photoId = r.data.photoId;
  r = await emp.get(`/api/photos/${photoId}`);
  check("photo served back byte-identical", r.status === 200 && Buffer.isBuffer(r.data) && r.data.equals(photoBytes));
  check("photo requires auth", (await anon.get(`/api/photos/${photoId}`)).status === 401);
  const bad = new FormData();
  bad.append("file", new Blob(["not an image"], { type: "text/plain" }), "x.txt");
  check("non-image upload rejected", (await emp.req("POST", "/api/photos", undefined, { form: bad })).status === 400);
  check("fake photo id rejected on completion", (await emp.post(`/api/tasks/${pruneTaskId}/status`, { status: "completed", photoIds: ["0123456789abcdef01234567"] })).status === 400);
  r = await emp.post(`/api/tasks/${pruneTaskId}/status`, { status: "completed", note: "მოიჭრა 3 ტოტი", photoIds: [photoId], plantHealth: "healthy" });
  check("complete WITH photo", r.status === 200 && r.data.task.status === "completed" && r.data.task.photoIds.includes(photoId), r.data);
  r = await emp.get(`/api/plants/${plantId}`);
  check("plant health updated from completion", r.data.plant.health === "healthy");
  check("health log has the photo", r.data.healthLogs.some((l) => l.photoId === photoId));
  check("lastMaintenanceAt set", !!r.data.plant.lastMaintenanceAt);

  const p2 = (await upload(emp)).data.photoId;
  r = await emp.post(`/api/tasks/${schedTask._id}/status`, { status: "completed", photoIds: [p2] });
  check("complete recurring task", r.data.task?.status === "completed", r.data);
  r = await emp.get("/api/tasks?mine=1&status=open");
  const next = r.data.tasks.find((t) => t.scheduleId === scheduleId);
  const days = next ? Math.round((new Date(next.dueDate) - Date.now()) / 864e5) : null;
  check("recurrence created next occurrence in 2 days", next && days === 2, { days, next: next?.dueDate });

  r = await emp.post(`/api/plants/${plantId}/health`, { status: "damaged", note: "ქარმა დააზიანა", photoId: p2 });
  check("employee reports damage", r.status === 201, r.data);
  const issuePhoto = (await upload(emp, png([90, 90, 200]))).data.photoId;
  r = await emp.post("/api/issues", { plantId, description: "ტოტი ტროტუარზეა გადმოკიდებული", photoIds: [issuePhoto] });
  check("employee reports issue with photo", r.status === 201, r.data);
  const issueId = r.data.issue._id;

  section("Manager: notifications, issue → task → resolved");
  r = await mgr.get("/api/notifications");
  const titles = r.data.notifications.map((n) => n.title);
  check("manager notified: task done, damage, issue", titles.some((t) => t.includes("დასრულდა")) && titles.some((t) => t.includes(tagId)) && titles.some((t) => t.includes("პრობლემა")), titles.slice(0, 6));
  check("mark all notifications read", (await mgr.post("/api/notifications/read", {})).status === 200 && (await mgr.get("/api/notifications")).data.unread === 0);
  r = await mgr.post(`/api/issues/${issueId}/task`, { type: "pruning", assigneeId: empId, priority: "high", dueDate: new Date().toISOString() });
  check("convert issue to task", r.status === 201, r.data);
  const issueTaskId = r.data.task._id;
  check("second task from same issue blocked", (await mgr.post(`/api/issues/${issueId}/task`, { type: "pruning", dueDate: new Date().toISOString() })).status === 400);
  const p3 = (await upload(emp)).data.photoId;
  await emp.post(`/api/tasks/${issueTaskId}/status`, { status: "completed", photoIds: [p3], plantHealth: "healthy" });
  r = await mgr.get("/api/issues?status=resolved");
  check("completing the task resolved the issue", r.data.issues.some((i) => i._id === issueId));
  r = await mgr.patch(`/api/schedules/${scheduleId}`, { active: false });
  check("pause schedule", r.data.schedule?.active === false);
  r = await mgr.get(`/api/tasks?areaId=${areaId}&status=pending`);
  check("pausing removed the pending occurrence", !r.data.tasks.some((t) => t.scheduleId === scheduleId));
  r = await mgr.post(`/api/tasks/${pruneTaskId}/status`, { status: "pending" });
  check("manager can reopen a completed task", r.data.task?.status === "pending");
  check("employee cannot reopen", (await emp.post(`/api/tasks/${issueTaskId}/status`, { status: "pending" })).status === 403);

  section("Cross-manager isolation");
  check("manager2 login", (await mgr2.login("manager2@demo.ge")).status === 200);
  check("manager2 can't open manager1's task", (await mgr2.get(`/api/tasks/${pruneTaskId}`)).status === 403);
  check("manager2 can't edit manager1's area", (await mgr2.patch(`/api/areas/${areaId}`, { name: "x" })).status === 403);

  section("Tokens & accounts");
  const oldRefresh = admin.cookies.get("gm_refresh");
  r = await admin.post("/api/auth/refresh");
  check("refresh rotates tokens", r.status === 200 && admin.cookies.get("gm_refresh") !== oldRefresh);
  const thief = new Client("thief");
  thief.cookies.set("gm_refresh", oldRefresh);
  check("reused (stolen) refresh token rejected", (await thief.post("/api/auth/refresh")).status === 401);
  check("…and all of that user's sessions revoked", (await admin.post("/api/auth/refresh")).status === 401);
  await admin.login("admin@demo.ge");
  check("change password: wrong current → 400", (await emp.post("/api/auth/change-password", { currentPassword: "x", newPassword: "NewPass123" })).status === 400);
  check("change password", (await emp.post("/api/auth/change-password", { currentPassword: PASSWORD, newPassword: "NewPass123" })).status === 200);
  check("login with new password", (await new Client("e").login(`emp-${stamp}@demo.ge`, "NewPass123")).status === 200);
  check("admin deactivates employee", (await admin.patch(`/api/users/${empId}`, { active: false })).data.user?.active === false);
  check("deactivated user can't log in", (await new Client("e").login(`emp-${stamp}@demo.ge`, "NewPass123")).status === 401);
  check("admin can't deactivate self", (await admin.patch(`/api/users/${(await admin.get("/api/auth/me")).data.user._id}`, { active: false })).status === 400);
  check("logout", (await mgr.post("/api/auth/logout")).status === 200 && (await mgr.get("/api/tasks")).status === 401);

  section("Pages render (SSR shell)");
  for (const p of ["/", "/areas", `/areas/${areaId}`, `/areas/${areaId}/labels`, "/plants", `/plants/${tagId}`, "/scan", "/tasks", `/tasks/${pruneTaskId}`, "/my-tasks", "/schedules", "/issues", "/issues/new", "/species", "/users", "/notifications", "/profile"]) {
    const res = await admin.get(p);
    check(`GET ${p}`, res.status === 200, res.status);
  }

  console.log(`\n${failed ? "✗" : "✓"} ${passed} passed, ${failed} failed`);
  console.log(`(created: area ${areaId}, plant ${tagId}, user emp-${stamp}@demo.ge)`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
