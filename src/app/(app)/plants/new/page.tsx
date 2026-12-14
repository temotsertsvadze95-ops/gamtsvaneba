"use client";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/common";
import { PlantForm } from "@/components/plant-form";

export default function NewPlantPage() {
  const areaId = useSearchParams().get("areaId") ?? undefined;
  return (
    <>
      <PageHeader title="მცენარის რეგისტრაცია" description="უნიკალური ID და QR კოდი შეიქმნება ავტომატურად" back={areaId ? `/areas/${areaId}` : "/plants"} />
      <PlantForm defaultAreaId={areaId} />
    </>
  );
}
