import Link from "next/link";
import { Logo } from "@/components/shared/Logo";

export default function NotFound() {
  return (
    <div className="page-message">
      <Logo />
      <div className="page-message-card">
        <p className="eyebrow">404</p>
        <h1>This page doesn&apos;t exist.</h1>
        <p>The link may be broken, or the form may have been deleted.</p>
        <div className="page-message-actions">
          <Link href="/" className="btn btn-primary">
            Go to my forms
          </Link>
        </div>
      </div>
    </div>
  );
}
