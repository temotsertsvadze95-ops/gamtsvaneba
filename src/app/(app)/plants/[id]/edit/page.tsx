"use client";
import { useParams } from "next/navigation";
import { useApi } from "@/hooks/use-api";
import { ErrorBox, LoadingList, PageHeader } from "@/components/common";
import { PlantForm } from "@/components/plant-form";
import type { PlantDTO } from "@/lib/types";

export default function EditPlantPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useApi<{ plant: PlantDTO }>(`/api/plants/${id}`);
  return (
    <>
      <PageHeader title={data ? `რედაქტირება: ${data.plant.tagId}` : "რედაქტირება"} back={`/plants/${id}`} />
      {error ? <ErrorBox message={error} /> : data ? <PlantForm plant={data.plant} /> : <LoadingList />}
    </>
  );
}
