"use client";
import { useParams } from "next/navigation";
import { useApi } from "@/hooks/use-api";
import { ErrorBox, LoadingList, PageHeader } from "@/components/common";
import { AreaForm } from "@/components/area-form";
import type { AreaDTO } from "@/lib/types";

export default function EditAreaPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useApi<{ area: AreaDTO }>(`/api/areas/${id}`);
  return (
    <>
      <PageHeader title="ტერიტორიის რედაქტირება" back={`/areas/${id}`} />
      {error ? <ErrorBox message={error} /> : data ? <AreaForm area={data.area} /> : <LoadingList />}
    </>
  );
}
