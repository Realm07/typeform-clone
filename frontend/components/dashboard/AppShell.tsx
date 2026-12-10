"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
  const sidebarRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      sidebarRef.current
        ?.querySelector<HTMLElement>(".sidebar-close")
        ?.focus();
    }, 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        return;
      }

      if (event.key !== "Tab" || !sidebarRef.current) {
        return;
      }

      const focusable = Array.from(
        sidebarRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !sidebarRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !sidebarRef.current.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
  }, [menuOpen]);

  const workspaceName = creator.name.split(" ")[0] || "My";

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <aside
        ref={sidebarRef}
        id="app-sidebar"
        className={menuOpen ? "sidebar sidebar-open" : "sidebar"}
      >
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
            ref={menuButtonRef}
            type="button"
            className="icon-button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation"
            aria-expanded={menuOpen}
            aria-controls="app-sidebar"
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
