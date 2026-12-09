import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BuilderClient } from "@/components/builder/BuilderClient";
import { ApiError, api } from "@/lib/api";
import type { Form } from "@/lib/types";

export const dynamic = "force-dynamic";

interface BuilderPageProps {
  params: Promise<{ id: string }>;
}

const loadForm = cache(async (id: string): Promise<Form | null> => {
  const formId = Number(id);
  if (!Number.isInteger(formId) || formId <= 0) {
    return null;
  }
  try {
    return await api.getForm(formId);
  } catch (problem) {
    if (problem instanceof ApiError && problem.status === 404) {
      return null;
    }
    throw problem;
  }
});

export async function generateMetadata({
  params,
}: BuilderPageProps): Promise<Metadata> {
  const { id } = await params;
  const form = await loadForm(id);
  return {
    title: form ? `${form.title} · Builder` : "Builder",
  };
}

export default async function BuilderPage({ params }: BuilderPageProps) {
  const { id } = await params;
  const form = await loadForm(id);

  if (!form) {
    notFound();
  }

  return <BuilderClient initialForm={form} />;
}
