// Collections the admin panel can browse and edit (safe for client and server).
// An allowlist, because the embedded stores (Redis / local files) cannot list collections.

export type AdminCollection = {
  label: string;
  /** field whose values the dashboard counts (role, status…) */
  group?: string;
  /** date field for "added in the last 7 days" and default sort */
  dateField?: string;
};

export const ADMIN_COLLECTIONS: Record<string, AdminCollection> = {
  users: { label: "მომხმარებლები", group: "role" },
  areas: { label: "ტერიტორიები", group: "type" },
  plants: { label: "მცენარეები", group: "health" },
  species: { label: "სახეობები", group: "kind" },
  tasks: { label: "დავალებები", group: "status" },
  schedules: { label: "გრაფიკები", group: "taskType" },
  healthLogs: { label: "ჯანმრთელობის ისტორია", group: "status" },
  issues: { label: "პრობლემები", group: "status" },
  notifications: { label: "შეტყობინებები", group: "read" },
  invites: { label: "მოსაწვევები", group: "role" },
  sessions: { label: "სესიები" },
  counters: { label: "მთვლელები", dateField: "" },
  "photos.files": { label: "ფოტოები", dateField: "uploadDate" },
};

export const dateFieldOf = (name: string) => ADMIN_COLLECTIONS[name]?.dateField ?? "createdAt";

export const FILTER_OPS = {
  eq: "=",
  ne: "≠",
  contains: "შეიცავს",
  gt: ">",
  lt: "<",
  exists: "არსებობს",
} as const;
export type FilterOp = keyof typeof FILTER_OPS;
export type AdminFilter = { field: string; op: FilterOp; value: string };
