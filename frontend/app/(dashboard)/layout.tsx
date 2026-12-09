import { AppShell } from "@/components/dashboard/AppShell";
import { api } from "@/lib/api";
import type { Creator } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let creator: Creator = {
    id: 1,
    name: "Maya Chen",
    email: "maya@formstudio.co",
    created_at: new Date().toISOString(),
  };

  try {
    creator = await api.getCreator();
  } catch {
    // The dashboard page shows a clear error if the API is down.
  }

  return <AppShell creator={creator}>{children}</AppShell>;
}
