// Shared enums + Georgian labels (safe for client and server)

export const ROLES = ["admin", "manager", "employee"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABELS: Record<Role, string> = {
  admin: "ადმინისტრატორი",
  manager: "მენეჯერი",
  employee: "თანამშრომელი",
};

export const AREA_TYPES = ["park", "street", "courtyard", "square", "other"] as const;
export type AreaType = (typeof AREA_TYPES)[number];
export const AREA_TYPE_LABELS: Record<AreaType, string> = {
  park: "პარკი",
  street: "ქუჩა",
  courtyard: "ეზო",
  square: "სკვერი",
  other: "სხვა",
};

export const PLANT_KINDS = ["tree", "shrub", "flower", "grass", "other"] as const;
export type PlantKind = (typeof PLANT_KINDS)[number];
export const PLANT_KIND_LABELS: Record<PlantKind, string> = {
  tree: "ხე",
  shrub: "ბუჩქი",
  flower: "ყვავილი",
  grass: "გაზონი",
  other: "სხვა",
};

export const HEALTH_STATUSES = ["healthy", "newly_planted", "damaged", "dried_out"] as const;
export type HealthStatus = (typeof HEALTH_STATUSES)[number];
export const HEALTH_LABELS: Record<HealthStatus, string> = {
  healthy: "ჯანსაღი",
  newly_planted: "ახლად დარგული",
  damaged: "დაზიანებული",
  dried_out: "გამხმარი",
};
/** One line telling crews when to pick each health state. */
export const HEALTH_HINTS: Record<HealthStatus, string> = {
  healthy: "იზრდება ნორმალურად, დაზიანება არ ჩანს",
  newly_planted: "დარგულია ბოლო თვეებში, სჭირდება ხშირი მორწყვა",
  damaged: "ტოტი, ქერქი ან ფოთოლი დაზიანებულია, მაგრამ ცოცხალია",
  dried_out: "გამხმარია ან მკვდარი, საჭიროებს შეცვლას",
};
/** Fill colour of each health state in bars and dots (matches HEALTH_BADGE and the PlantThumb ring). */
export const HEALTH_FILL: Record<HealthStatus, string> = {
  healthy: "bg-lime",
  newly_planted: "bg-sky-300",
  damaged: "bg-orange-500",
  dried_out: "bg-red-500",
};
export const HEALTH_BADGE: Record<HealthStatus, "lime" | "blue" | "amber" | "red"> = {
  healthy: "lime",
  newly_planted: "blue",
  damaged: "amber",
  dried_out: "red",
};

export const TASK_TYPES = ["watering", "spraying", "fertilizing", "pruning", "replacement", "inspection"] as const;
export type TaskType = (typeof TASK_TYPES)[number];
export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  watering: "მორწყვა",
  spraying: "შეწამვლა",
  fertilizing: "განოყიერება",
  pruning: "გასხვლა",
  replacement: "ჩანაცვლება",
  inspection: "დათვალიერება",
};

export const TASK_STATUSES = ["pending", "in_progress", "completed"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: "მოლოდინში",
  in_progress: "მიმდინარე",
  completed: "დასრულებული",
};
export const TASK_STATUS_BADGE: Record<TaskStatus, "stone" | "blue" | "green"> = {
  pending: "stone",
  in_progress: "blue",
  completed: "green",
};

export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "დაბალი",
  medium: "საშუალო",
  high: "მაღალი",
};
// priority stays neutral: red is reserved for overdue work and dried-out plants
export const PRIORITY_BADGE: Record<Priority, "stone" | "strong"> = {
  low: "stone",
  medium: "stone",
  high: "strong",
};

export const ISSUE_STATUSES = ["open", "resolved"] as const;
export type IssueStatus = (typeof ISSUE_STATUSES)[number];
export const ISSUE_STATUS_LABELS: Record<IssueStatus, string> = {
  open: "ღია",
  resolved: "მოგვარებული",
};

export const TARGET_TYPES = ["plant", "area"] as const;
export type TargetType = (typeof TARGET_TYPES)[number];

/** Species care-interval field for each schedulable task type */
export const SPECIES_INTERVAL_FIELDS: Partial<Record<TaskType, string>> = {
  watering: "wateringDays",
  spraying: "sprayingDays",
  fertilizing: "fertilizingDays",
  pruning: "pruningDays",
  inspection: "inspectionDays",
};

export const DEFAULT_CENTER: [number, number] = [41.7151, 44.8271]; // Tbilisi

export const ACCESS_COOKIE = "gm_access";
export const REFRESH_COOKIE = "gm_refresh";
