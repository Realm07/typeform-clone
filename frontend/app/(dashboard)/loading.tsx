export default function DashboardLoading() {
  return (
    <div className="dashboard-page">
      <div className="dashboard-skeleton-header">
        <div className="skeleton skeleton-line skeleton-line-sm" />
        <div className="skeleton skeleton-line skeleton-line-lg" />
      </div>
      <div className="form-grid">
        {[0, 1, 2].map((item) => (
          <div key={item} className="form-card form-card-skeleton">
            <div className="skeleton skeleton-preview" />
            <div className="skeleton-card-body">
              <div className="skeleton skeleton-line skeleton-line-md" />
              <div className="skeleton skeleton-line skeleton-line-sm" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
