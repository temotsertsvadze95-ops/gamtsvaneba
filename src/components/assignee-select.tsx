"use client";
import { useApi } from "@/hooks/use-api";
import { NativeSelect } from "@/components/ui/native-select";
import { ROLE_LABELS } from "@/lib/constants";
import type { UserDTO } from "@/lib/types";

/** Users the current admin/manager may assign work to (API scopes the list) */
export function AssigneeSelect({ id, value, onChange, allowEmpty = true, emptyLabel = "— დაუნიშნავი —" }: {
  id?: string; value: string; onChange: (v: string) => void; allowEmpty?: boolean; emptyLabel?: string;
}) {
  const { data } = useApi<{ users: UserDTO[] }>("/api/users?active=1");
  const users = (data?.users ?? []).filter((u) => u.role !== "admin");
  return (
    <NativeSelect id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      {allowEmpty && <option value="">{emptyLabel}</option>}
      {users.map((u) => (
        <option key={u._id} value={u._id}>
          {u.name} ({ROLE_LABELS[u.role]})
        </option>
      ))}
    </NativeSelect>
  );
}
