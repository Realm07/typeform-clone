import type { Metadata } from "next";
import { Icon } from "@/components/shared/Icon";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { api } from "@/lib/api";
import { initials } from "@/lib/format";
import type { Creator } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings",
};

const PLACEHOLDERS = [
  {
    icon: "users" as const,
    title: "Team & collaboration",
    text: "Invite teammates, leave comments, and share folders.",
  },
  {
    icon: "integrations" as const,
    title: "Integrations & webhooks",
    text: "Send new responses to Slack, Notion, Sheets, or your own API.",
  },
  {
    icon: "credit-card" as const,
    title: "Payments",
    text: "Collect payments or upload files inside a typeform.",
  },
];

export default async function SettingsPage() {
  let creator: Creator = {
    id: 1,
    name: "Maya Chen",
    email: "maya@formstudio.co",
    created_at: new Date().toISOString(),
  };

  try {
    creator = await api.getCreator();
  } catch {
    // Keep the friendly fallback profile visible while the API is offline.
  }

  return (
    <div className="dashboard-page settings-page">
      <header className="simple-page-header">
        <p className="dashboard-breadcrumb">My workspace</p>
        <h1 className="dashboard-title">Settings</h1>
        <p className="simple-page-subtitle">
          Your profile, appearance, and workspace preferences.
        </p>
      </header>

      <section className="settings-section">
        <div className="settings-section-heading">
          <h2>Profile</h2>
          <p>This demo uses one default creator. No sign-in is required.</p>
        </div>
        <div className="settings-card profile-card">
          <div className="profile-avatar">{initials(creator.name)}</div>
          <div className="profile-details">
            <strong>{creator.name}</strong>
            <span>{creator.email}</span>
          </div>
          <span className="profile-badge">Default creator</span>
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <h2>Appearance</h2>
          <p>Choose how the workspace looks on this device.</p>
        </div>
        <div className="settings-card settings-row">
          <div className="settings-row-icon">
            <Icon name="moon" size={20} />
          </div>
          <div className="settings-row-copy">
            <strong>Dark mode</strong>
            <span>Switch between light and dark. Your choice is remembered.</span>
          </div>
          <ThemeToggle />
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <h2>Workspace</h2>
          <p>These sections are placeholders for now.</p>
        </div>
        <div className="settings-placeholder-grid">
          {PLACEHOLDERS.map((item) => (
            <div key={item.title} className="settings-card placeholder-card">
              <div className="settings-row-icon">
                <Icon name={item.icon} size={20} />
              </div>
              <div>
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
              <span className="coming-soon-badge">Coming soon</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
