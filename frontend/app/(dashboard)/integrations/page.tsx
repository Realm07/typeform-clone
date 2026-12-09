import type { Metadata } from "next";
import { ComingSoonPage } from "@/components/dashboard/ComingSoonPage";

export const metadata: Metadata = {
  title: "Integrations",
};

export default function IntegrationsPage() {
  return (
    <ComingSoonPage
      eyebrow="Connect"
      title="Integrations"
      description="Send responses where your team already works."
      icon="integrations"
      features={[
        "Webhooks with signed requests",
        "Slack and Notion notifications",
        "Google Sheets and Zapier sync",
      ]}
    />
  );
}
