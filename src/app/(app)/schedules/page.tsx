"use client";
import { useState } from "react";
import { useApi } from "@/hooks/use-api";
import { ErrorBox, LoadingList, PageHeader } from "@/components/common";
import { NativeSelect } from "@/components/ui/native-select";
import { ScheduleList } from "@/components/schedule-list";
import { ScheduleDialog } from "@/components/schedule-dialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import type { AreaDTO, ScheduleDTO } from "@/lib/types";

export default function SchedulesPage() {
  const [areaId, setAreaId] = useState("");
  const areas = useApi<{ areas: AreaDTO[] }>("/api/areas");
  const { data, error, reload } = useApi<{ schedules: ScheduleDTO[] }>(`/api/schedules${areaId ? `?areaId=${areaId}` : ""}`);
  return (
    <>
      <PageHeader
        title="მოვლის გრაფიკები"
        description="განმეორებადი სამუშაოები: შემდეგი დავალება იქმნება წინას დასრულებისას"
        actions={areaId && <ScheduleDialog key={areaId} areaId={areaId} onCreated={reload} trigger={<Button><Plus /> ტერიტორიის გრაფიკი</Button>} />}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="w-full max-w-xs">
        <NativeSelect value={areaId} onChange={(e) => setAreaId(e.target.value)}>
          <option value="">ყველა ტერიტორია</option>
          {areas.data?.areas.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
        </NativeSelect>
        </div>
        {!areaId && <p className="text-sm text-muted-foreground">ახალი გრაფიკისთვის აირჩიეთ ტერიტორია</p>}
      </div>
      {error && <ErrorBox message={error} />}
      {!data ? <LoadingList /> : <ScheduleList schedules={data.schedules} onChange={reload} canManage />}
      <p className="mt-4 text-xs text-muted-foreground">მცენარის ინდივიდუალური გრაფიკის დასამატებლად გახსენით მცენარის გვერდი.</p>
    </>
  );
}
