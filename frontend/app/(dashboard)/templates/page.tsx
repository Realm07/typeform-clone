import type { Metadata } from "next";
import { ComingSoonPage } from "@/components/dashboard/ComingSoonPage";

export const metadata: Metadata = {
  title: "Templates",
};

export default function TemplatesPage() {
  return (
    <ComingSoonPage
      eyebrow="Inspiration"
      title="Templates"
      description="Start faster with a form made for the moment."
      icon="templates"
      features={[
        "Customer feedback and NPS templates",
        "Event registration and waitlists",
        "Team retrospectives and research surveys",
      ]}
    />
  );
}
