import {
  Link,
  NavLink,
  Outlet,
  useLocation,
} from "react-router-dom";

import "./CodeOfConductLayout.css";

const conductSections = [
  {
    label: "Overview",
    description: "Policy health and recent activity",
    path: "/gameops/code-of-conduct",
    end: true,
  },
  {
    label: "Game Rules",
    description: "Player-facing rules and penalties",
    path: "/gameops/code-of-conduct/rules",
  },
  {
    label: "Moderator Policies",
    description: "Internal investigation guidance",
    path: "/gameops/code-of-conduct/moderation",
  },
  {
    label: "Enforcement Matrix",
    description: "Standardised enforcement actions",
    path: "/gameops/code-of-conduct/enforcement",
  },
  {
    label: "Appeals",
    description: "Review player appeal requests",
    path: "/gameops/code-of-conduct/appeals",
  },
  {
    label: "Version History",
    description: "Policy changes and audit history",
    path: "/gameops/code-of-conduct/history",
  },
];

const pageLabels: Record<string, string> = {
  "/gameops/code-of-conduct": "Overview",
  "/gameops/code-of-conduct/rules": "Game Rules",
  "/gameops/code-of-conduct/moderation": "Moderator Policies",
  "/gameops/code-of-conduct/enforcement": "Enforcement Matrix",
  "/gameops/code-of-conduct/appeals": "Appeals",
  "/gameops/code-of-conduct/history": "Version History",
};

export default function CodeOfConductLayout() {
  const location = useLocation();

  const currentPage =
    pageLabels[location.pathname] ?? "Overview";

  return (
    <div className="conduct-layout">
      <aside className="conduct-section-sidebar">
        <div className="conduct-sidebar-heading">
          <span className="conduct-sidebar-eyebrow">
            Game governance
          </span>

          <h2>Code of Conduct</h2>

          <p>
            Manage player rules, moderator guidance,
            enforcement, and appeals.
          </p>
        </div>

        <nav
          className="conduct-section-nav"
          aria-label="Code of Conduct sections"
        >
          {conductSections.map((section) => (
            <NavLink
              key={section.path}
              to={section.path}
              end={section.end}
              className={({ isActive }) =>
                isActive
                  ? "conduct-section-link active"
                  : "conduct-section-link"
              }
            >
              <span className="conduct-section-link-title">
                {section.label}
              </span>

              <span className="conduct-section-link-description">
                {section.description}
              </span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="conduct-page-content">
        <nav
          className="conduct-breadcrumbs"
          aria-label="Breadcrumb"
        >
          <Link to="/dashboard">Dashboard</Link>

          <span aria-hidden="true">/</span>

          <Link to="/gameops">GameOps</Link>

          <span aria-hidden="true">/</span>

          {location.pathname === "/gameops/code-of-conduct" ? (
            <span aria-current="page">
              Code of Conduct
            </span>
          ) : (
            <>
              <Link to="/gameops/code-of-conduct">
                Code of Conduct
              </Link>

              <span aria-hidden="true">/</span>

              <span aria-current="page">
                {currentPage}
              </span>
            </>
          )}
        </nav>

        <Outlet />
      </main>
    </div>
  );
}