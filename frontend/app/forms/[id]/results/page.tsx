import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ResultsClient } from "@/components/results/ResultsClient";
import { ApiError, api } from "@/lib/api";

export const dynamic = "force-dynamic";

interface ResultsPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}

const loadResults = cache(async (id: string) => {
  const formId = Number(id);
  if (!Number.isInteger(formId) || formId <= 0) {
    return null;
  }
  try {
    const [form, summary, responses] = await Promise.all([
      api.getForm(formId),
      api.getSummary(formId),
      api.listResponses(formId),
    ]);
    return { form, summary, responses };
  } catch (problem) {
    if (problem instanceof ApiError && problem.status === 404) {
      return null;
    }
    throw problem;
  }
});

export async function generateMetadata({
  params,
}: ResultsPageProps): Promise<Metadata> {
  const { id } = await params;
  const data = await loadResults(id);
  return {
    title: data ? `Results · ${data.form.title}` : "Results",
  };
}

export default async function ResultsPage({
  params,
  searchParams,
}: ResultsPageProps) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await loadResults(id);

  if (!data) {
    notFound();
  }

  return (
    <ResultsClient
      form={data.form}
      summary={data.summary}
      responses={data.responses}
      initialTab={tab === "responses" ? "responses" : "summary"}
    />
  );
}
