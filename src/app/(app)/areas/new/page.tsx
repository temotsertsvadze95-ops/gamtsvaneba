"use client";
import { PageHeader } from "@/components/common";
import { AreaForm } from "@/components/area-form";

export default function NewAreaPage() {
  return (
    <>
      <PageHeader title="ახალი ტერიტორია" back="/areas" />
      <AreaForm />
    </>
  );
}
