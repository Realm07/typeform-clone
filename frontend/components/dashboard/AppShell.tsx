"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/shared/Icon";
import { Logo } from "@/components/shared/Logo";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { useToast } from "@/components/shared/ToastProvider";
import { initials } from "@/lib/format";
import type { Creator } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  soon?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Forms", icon: "forms" },
  { href: "/templates", label: "Templates", icon: "templates" },
  { href: "/integrations", label: "Integrations", icon: "integrations", soon: true },
  { href: "/settings", label: "Settings", icon: "settings" },
];

export function AppShell({
  creator,
  children,
}: {
  creator: Creator;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  const workspaceName = creator.name.split(" ")[0] || "My";

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <aside className={menuOpen ? "sidebar sidebar-open" : "sidebar"}>
        <div className="sidebar-top">
          <div className="sidebar-logo-row">
            <Link href="/" className="sidebar-logo" aria-label="typeform home">
              <Logo />
            </Link>
            <button
              type="button"
              className="icon-button sidebar-close"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation"
            >
              <Icon name="close" size={20} />
            </button>
          </div>

          <button
            type="button"
            className="workspace-switcher"
            onClick={() =>
              showToast("Workspace switching is coming soon.", "info")
            }
          >
            <span className="workspace-avatar">{initials(creator.name)}</span>
            <span className="workspace-text">
              <strong>{workspaceName}&apos;s workspace</strong>
              <span>Free plan</span>
            </span>
            <Icon name="chevron-down" size={15} />
          </button>

          <nav className="sidebar-nav" aria-label="Main navigation">
            <p className="sidebar-label">Workspace</p>
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    active ? "sidebar-link sidebar-link-active" : "sidebar-link"
                  }
                >
                  <Icon name={item.icon} size={19} />
                  <span className="sidebar-link-label">{item.label}</span>
                  {item.soon ? <span className="soon-chip">Soon</span> : null}
                </Link>
              );
            })}
          </nav>

          <div className="sidebar-callout">
            <div className="sidebar-callout-icon">
              <Icon name="sparkles" size={18} />
            </div>
            <p>Make your first form feel effortless.</p>
            <Link href="/templates" className="sidebar-callout-link">
              Browse templates
              <Icon name="arrow-right" size={14} />
            </Link>
          </div>
        </div>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="sidebar-link sidebar-help-button"
            onClick={() =>
              showToast("The help center is coming soon.", "info")
            }
          >
            <Icon name="help" size={19} />
            <span>Help &amp; resources</span>
          </button>
          <div className="sidebar-user">
            <Link href="/settings" className="sidebar-user-link">
              <span className="user-avatar">{initials(creator.name)}</span>
              <span className="sidebar-user-text">
                <strong>{creator.name}</strong>
                <span>{creator.email}</span>
              </span>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {menuOpen ? (
        <button
          type="button"
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <div className="app-content">
        <header className="mobile-topbar">
          <button
            type="button"
            className="icon-button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation"
          >
            <Icon name="menu" size={22} />
          </button>
          <Link href="/" aria-label="typeform home">
            <Logo small />
          </Link>
          <ThemeToggle />
        </header>
        <main className="app-main" id="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}
