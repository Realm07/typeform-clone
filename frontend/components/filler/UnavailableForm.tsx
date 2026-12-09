import Link from "next/link";
import { Icon } from "@/components/shared/Icon";

interface UnavailableFormProps {
  message?: string;
}

export function UnavailableForm({ message }: UnavailableFormProps) {
  return (
    <div className="public-unavailable">
      <Link href="/" className="public-unavailable-brand">
        typeform
      </Link>
      <div className="public-unavailable-card">
        <div className="public-unavailable-icon">
          <Icon name="warning" size={26} />
        </div>
        <p className="eyebrow">Form unavailable</p>
        <h1>This typeform isn&apos;t accepting responses.</h1>
        <p>
          {message ||
            "The form may be a draft, may have been unpublished, or the link could be incorrect."}
        </p>
        <Link href="/" className="btn btn-primary">
          <Icon name="arrow-left" size={16} />
          Go to my forms
        </Link>
      </div>
    </div>
  );
}
