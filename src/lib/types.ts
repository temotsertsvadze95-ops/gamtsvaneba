// Client-facing JSON shapes (ObjectIds serialized as strings, dates as ISO strings)
import type {
  AreaType, HealthStatus, IssueStatus, PlantKind, Priority, Role, TargetType, TaskStatus, TaskType,
} from "./constants";

export type GeoPoint = { lat: number; lng: number };

export interface UserDTO {
  _id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  managerId?: string | null;
  active: boolean;
  createdAt: string;
}

export interface AreaDTO {
  _id: string;
  code: string;
  name: string;
  type: AreaType;
  address: string;
  location?: GeoPoint | null;
  description?: string;
  sizeSqm?: number | null;
  managerIds: string[];
  createdAt: string;
  plantCount?: number;
  openTaskCount?: number;
  health?: Partial<Record<HealthStatus, number>>;
  /** newest field photo from the area's tasks (list cover) */
  coverPhotoId?: string | null;
}

export interface SpeciesDTO {
  _id: string;
  name: string;
  latinName?: string;
  kind: PlantKind;
  wateringDays?: number | null;
  sprayingDays?: number | null;
  fertilizingDays?: number | null;
  pruningDays?: number | null;
  inspectionDays?: number | null;
  notes?: string;
}

export interface PlantDTO {
  _id: string;
  tagId: string;
  areaId: string;
  speciesId: string;
  plantedAt?: string | null;
  health: HealthStatus;
  location?: GeoPoint | null;
  notes?: string;
  lastMaintenanceAt?: string | null;
  nextMaintenanceAt?: string | null;
  createdAt: string;
  area?: Pick<AreaDTO, "_id" | "name" | "code">;
  species?: Pick<SpeciesDTO, "_id" | "name" | "latinName" | "kind">;
}

export interface HealthLogDTO {
  _id: string;
  plantId: string;
  status: HealthStatus;
  previousStatus?: HealthStatus;
  note?: string;
  photoId?: string | null;
  userId: string;
  userName?: string;
  createdAt: string;
}

export interface TaskDTO {
  _id: string;
  title: string;
  type: TaskType;
  targetType: TargetType;
  areaId: string;
  plantId?: string | null;
  assigneeId?: string | null;
  createdBy: string;
  priority: Priority;
  dueDate: string;
  status: TaskStatus;
  notes?: string;
  scheduleId?: string | null;
  issueId?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  completionNote?: string;
  photoIds: string[];
  createdAt: string;
  area?: Pick<AreaDTO, "_id" | "name" | "code">;
  plant?: Pick<PlantDTO, "_id" | "tagId"> & { speciesName?: string };
  assignee?: Pick<UserDTO, "_id" | "name">;
}

export interface ScheduleDTO {
  _id: string;
  targetType: TargetType;
  areaId: string;
  plantId?: string | null;
  taskType: TaskType;
  intervalDays: number;
  assigneeId?: string | null;
  priority: Priority;
  nextDueAt: string;
  active: boolean;
  notes?: string;
  createdAt: string;
  area?: Pick<AreaDTO, "_id" | "name" | "code">;
  plant?: Pick<PlantDTO, "_id" | "tagId">;
  assignee?: Pick<UserDTO, "_id" | "name">;
}

export interface IssueDTO {
  _id: string;
  areaId: string;
  plantId?: string | null;
  reportedBy: string;
  description: string;
  photoIds: string[];
  status: IssueStatus;
  taskId?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  area?: Pick<AreaDTO, "_id" | "name" | "code">;
  plant?: Pick<PlantDTO, "_id" | "tagId">;
  reporter?: Pick<UserDTO, "_id" | "name">;
}

export interface NotificationDTO {
  _id: string;
  title: string;
  body?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface InviteDTO {
  _id: string;
  email: string;
  name?: string;
  role: Role;
  managerId?: string | null;
  token: string;
  expiresAt: string;
  usedAt?: string | null;
  createdAt: string;
}

export interface SessionUser {
  _id: string;
  name: string;
  email: string;
  role: Role;
}
