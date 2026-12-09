import type { FormStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: FormStatus }) {
  return (
    <span className={`status-badge status-${status}`}>
      <span className="status-dot" />
      {status === "published" ? "Published" : "Draft"}
    </span>
  );
}
