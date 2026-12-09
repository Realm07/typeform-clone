import type { Metadata } from "next";
import { cache } from "react";
import { FormFiller } from "@/components/filler/FormFiller";
import { UnavailableForm } from "@/components/filler/UnavailableForm";
import { ApiError, api } from "@/lib/api";
import type { Form } from "@/lib/types";

export const dynamic = "force-dynamic";

interface PublicFormPageProps {
  params: Promise<{ slug: string }>;
}

// Metadata and the page share one API request per visitor.
const loadPublicForm = cache((slug: string) => api.getPublicForm(slug));

export async function generateMetadata({
  params,
}: PublicFormPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const form = await loadPublicForm(slug);
    return {
      title: form.title,
      description: form.description || undefined,
      openGraph: {
        title: form.title,
        description: form.description || undefined,
        type: "website",
      },
    };
  } catch {
    return { title: "Typeform" };
  }
}

export default async function PublicFormPage({
  params,
}: PublicFormPageProps) {
  const { slug } = await params;

  let form: Form;
  try {
    form = await loadPublicForm(slug);
  } catch (problem) {
    if (problem instanceof ApiError) {
      return <UnavailableForm message={problem.message} />;
    }
    throw problem;
  }

  return <FormFiller form={form} />;
}
