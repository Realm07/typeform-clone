import Link from "next/link";
import { Icon, type IconName } from "@/components/shared/Icon";

interface ComingSoonPageProps {
  eyebrow: string;
  title: string;
  description: string;
  icon: IconName;
  features: string[];
}

export function ComingSoonPage({
  eyebrow,
  title,
  description,
  icon,
  features,
}: ComingSoonPageProps) {
  return (
    <div className="dashboard-page">
      <header className="simple-page-header">
        <p className="dashboard-breadcrumb">{eyebrow}</p>
        <h1 className="dashboard-title">{title}</h1>
        <p className="simple-page-subtitle">{description}</p>
      </header>

      <div className="coming-soon-card">
        <div className="coming-soon-icon">
          <Icon name={icon} size={28} />
        </div>
        <span className="coming-soon-badge">Coming soon</span>
        <h2>We&apos;re still building this space.</h2>
        <p>
          The form builder, respondent flow, results, themes, and exports are
          ready to use today. This part is a placeholder for a future release.
        </p>
        <ul className="coming-soon-list">
          {features.map((feature) => (
            <li key={feature}>
              <Icon name="check" size={15} />
              {feature}
            </li>
          ))}
        </ul>
        <Link href="/" className="btn btn-primary">
          <Icon name="arrow-left" size={16} />
          Back to my forms
        </Link>
      </div>
    </div>
  );
}
