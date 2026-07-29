import {
  Link,
  NavLink,
  Outlet,
  useLocation,
} from "react-router-dom";

import "./GameLauncherLayout.css";
import type { AppRole } from "../../utils/roles";
import { isViewer } from "../../utils/roles";

const launcherSections = [
  {
    label: "Play Jumper 3D",
    path: "/gameops/game-launcher",
    end: true,
  },
  {
    label: "Server Manager",
    path: "/gameops/game-launcher/servers",
  },
  {
    label: "Player Reports",
    path: "/gameops/game-launcher/reports",
  },
  {
    label: "Game Updates",
    path: "/gameops/game-launcher/updates",
  },
  {
    label: "Game Support",
    path: "/gameops/game-launcher/support",
  },
  {
    label: "Analytics",
    path: "/gameops/game-launcher/analytics",
  },
];

const pageLabels: Record<string, string> = {
  "/gameops/game-launcher": "Play Jumper 3D",
  "/gameops/game-launcher/servers": "Server Manager",
  "/gameops/game-launcher/reports": "Player Reports",
  "/gameops/game-launcher/updates": "Game Updates",
  "/gameops/game-launcher/support": "Game Support",
  "/gameops/game-launcher/analytics": "Analytics",
};

function GameLauncherLayout({
  currentUserRole = "viewer",
}: {
  currentUserRole?: AppRole;
}) {
  const location = useLocation();
  const viewerOnly = isViewer(currentUserRole);

  const currentPage =
    pageLabels[location.pathname] ?? "Play Jumper 3D";

  return (
    <div className="jumper-launcher-layout">
      <aside className="jumper-launcher-sidebar">
        <div className="jumper-launcher-brand">
          <span className="jumper-launcher-brand-icon">J3D</span>

          <div>
            <strong>Jumper 3D</strong>
            <span>Game Control Centre</span>
          </div>
        </div>

        <nav className="jumper-launcher-navigation">
          {launcherSections
            .filter((section) => !viewerOnly || section.end)
            .map((section) => (
            <NavLink
              key={section.path}
              to={section.path}
              end={section.end}
              className={({ isActive }) =>
                isActive
                  ? "jumper-launcher-link active"
                  : "jumper-launcher-link"
              }
            >
              {section.label}
            </NavLink>
            ))}
        </nav>

        <div className="jumper-launcher-status">
          <span className="jumper-launcher-status-dot" />

          <div>
            <strong>Cloud game</strong>
            <span>/game/ via CloudFront</span>
          </div>
        </div>
      </aside>

      <main className="jumper-launcher-content">
        <nav
          className="jumper-launcher-breadcrumbs"
          aria-label="Breadcrumb"
        >
          {viewerOnly ? (
            <>
              <span>Viewer demo</span>
              <span>/</span>
            </>
          ) : (
            <>
              <Link to="/dashboard">Dashboard</Link>
              <span>/</span>

              <Link to="/gameops">GameOps</Link>
              <span>/</span>
            </>
          )}

          {location.pathname === "/gameops/game-launcher" ? (
            <span aria-current="page">Game Launcher</span>
          ) : (
            <>
              <Link to="/gameops/game-launcher">
                Game Launcher
              </Link>

              <span>/</span>

              <span aria-current="page">{currentPage}</span>
            </>
          )}
        </nav>

        <Outlet />
      </main>
    </div>
  );
}

export default GameLauncherLayout;
