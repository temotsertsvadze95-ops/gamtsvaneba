import "server-only";
import { ObjectId, type Db, type Filter, type Document } from "mongodb";
import type { CurrentUser, UserDoc } from "./auth";
import { forbidden, notFound, badRequest } from "./api";

export interface AreaDoc {
  _id: ObjectId;
  code: string;
  name: string;
  type: string;
  address: string;
  location?: { lat: number; lng: number } | null;
  description?: string;
  sizeSqm?: number | null;
  managerIds: ObjectId[];
  createdAt: Date;
  updatedAt?: Date;
}

/** Area ids a manager is responsible for; null = unrestricted (admin) */
export async function managedAreaIds(db: Db, user: CurrentUser): Promise<ObjectId[] | null> {
  if (user.role === "admin") return null;
  if (user.role === "manager") {
    const areas = await db.collection<AreaDoc>("areas").find({ managerIds: user.id }, { projection: { _id: 1 } }).toArray();
    return areas.map((a) => a._id);
  }
  return [];
}

/** A manager who is not responsible for any area yet (a fresh sign-up) browses everything read-only, as demo data;
 * edits stay guarded by canManageArea, which still checks managerIds */
export async function isNewManager(db: Db, user: CurrentUser) {
  return user.role === "manager" && !(await managedAreaIds(db, user))?.length;
}

/** Filter for "work" collections (tasks, schedules, issues) by role */
export async function workScope(db: Db, user: CurrentUser, opts: { employeeField?: string } = {}): Promise<Filter<Document>> {
  if (user.role === "admin") return {};
  if (user.role === "manager") {
    const ids = await managedAreaIds(db, user);
    // also work assigned to the manager personally (e.g. sample tasks from sign-up)
    return { $or: [{ areaId: { $in: ids ?? [] } }, { [opts.employeeField ?? "assigneeId"]: user.id }] };
  }
  return { [opts.employeeField ?? "assigneeId"]: user.id };
}

export async function getAreaOr404(db: Db, areaId: ObjectId) {
  const area = await db.collection<AreaDoc>("areas").findOne({ _id: areaId });
  if (!area) throw notFound("ტერიტორია ვერ მოიძებნა");
  return area;
}

export function canManageArea(user: CurrentUser, area: Pick<AreaDoc, "managerIds">) {
  if (user.role === "admin") return true;
  if (user.role === "manager") return area.managerIds.some((m) => m.equals(user.id));
  return false;
}

export async function assertCanManageArea(db: Db, user: CurrentUser, areaId: ObjectId) {
  const area = await getAreaOr404(db, areaId);
  if (!canManageArea(user, area)) throw forbidden("ამ ტერიტორიის მართვის უფლება არ გაქვთ");
  return area;
}

/** Who may be assigned work by this user */
export async function assertCanAssign(db: Db, user: CurrentUser, assigneeId: ObjectId | null | undefined) {
  if (!assigneeId) return null;
  const assignee = await db.collection<UserDoc>("users").findOne({ _id: assigneeId, active: true });
  if (!assignee) throw badRequest("შემსრულებელი ვერ მოიძებნა");
  if (user.role === "admin") return assignee;
  if (user.role === "manager") {
    const isOwnEmployee = assignee.managerId?.equals(user.id);
    // Self-registered employees have no manager yet; any manager may assign them work
    const isUnmanagedEmployee = assignee.role === "employee" && !assignee.managerId;
    if (isOwnEmployee || isUnmanagedEmployee || assignee._id.equals(user.id)) return assignee;
  }
  throw forbidden("ამ თანამშრომლისთვის დავალების მიცემა არ შეგიძლიათ");
}
