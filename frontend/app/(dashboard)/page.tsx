import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { api } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My forms",
};

export default async function FormsPage() {
  const forms = await api.listForms();
  return <DashboardClient initialForms={forms} />;
}
