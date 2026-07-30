import { useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import Layout from "./components/Layout";

import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";

import DashboardPage from "./pages/DashboardPage";
import UsersPage from "./pages/UsersPage";
import DeploymentsPage from "./pages/DeploymentsPage";
import IncidentsPage from "./pages/IncidentsPage";
import SettingsPage from "./pages/SettingsPage";
import FaqPage from "./pages/FaqPage";
import HelpAssistantPage from "./pages/HelpAssistantPage";

import GameOpsPage from "./pages/GameOpsPage";
import GameServersPage from "./pages/GameServersPage";
import PlayerReportsPage from "./pages/PlayerReportsPage";
import GameUpdatesPage from "./pages/GameUpdatesPage";
import AnalyticsPage from "./pages/AnalyticsPage";

import CodeOfConductLayout from "./pages/CodeOfConduct/CodeOfConductLayout";
import CodeOfConductOverviewPage from "./pages/CodeOfConduct/OverviewPage";
import GameRulesPage from "./pages/CodeOfConduct/GameRulesPage";
import ModeratorPoliciesPage from "./pages/CodeOfConduct/ModeratorPoliciesPage";
import EnforcementMatrixPage from "./pages/CodeOfConduct/EnforcementMatrixPage";
import AppealsPage from "./pages/CodeOfConduct/AppealsPage";
import VersionHistoryPage from "./pages/CodeOfConduct/VersionHistoryPage";

import GameLauncherLayout from "./pages/GameLauncher/GameLauncherLayout";
import PlayGamePage from "./pages/GameLauncher/PlayGamePage";
import JumperServerManagerPage from "./pages/GameLauncher/JumperServerManagerPage";
import JumperPlayerReportsPage from "./pages/GameLauncher/JumperPlayerReportsPage";
import JumperGameUpdatesPage from "./pages/GameLauncher/JumperGameUpdatesPage";
import JumperAnalyticsPage from "./pages/GameLauncher/JumperAnalyticsPage";
import GameSupportPage from "./pages/GameLauncher/GameSupportPage";

import { getAppSettings } from "./services/settingsStorage";

import type { User } from "./types/user";
import { isViewer } from "./utils/roles";

type ProtectedLayoutProps = {
  token: string;
  currentUser: User | null;
  onLogout: () => void;
};

function ProtectedLayout({
  token,
  currentUser,
  onLogout,
}: ProtectedLayoutProps) {
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (
    isViewer(currentUser?.role) &&
    location.pathname !== "/game-launcher" &&
    location.pathname !== "/gameops/game-launcher"
  ) {
    return <Navigate to="/gameops/game-launcher" replace />;
  }

  return (
    <Layout
      currentUserName={currentUser?.username || "admin"}
      currentUserRole={currentUser?.role}
      onLogout={onLogout}
    />
  );
}

function App() {
  const savedUser = localStorage.getItem("current_user");

  const landingPage =
    getAppSettings().account.defaultLandingPage;

  const [token, setToken] = useState<string>(
    localStorage.getItem("access_token") || "",
  );

  const [currentUser, setCurrentUser] =
    useState<User | null>(() => {
      if (!savedUser) {
        return null;
      }

      try {
        return JSON.parse(savedUser) as User;
      } catch {
        localStorage.removeItem("current_user");
        return null;
      }
    });

  function handleLogin(
    accessToken: string,
    user: User,
  ) {
    localStorage.setItem(
      "access_token",
      accessToken,
    );

    localStorage.setItem(
      "current_user",
      JSON.stringify(user),
    );

    setToken(accessToken);
    setCurrentUser(user);
  }

  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("current_user");

    setToken("");
    setCurrentUser(null);
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            !token ? (
              <LoginPage onLogin={handleLogin} />
            ) : (
              <Navigate
                to={landingPage}
                replace
              />
            )
          }
        />

        <Route
          path="/signup"
          element={
            !token ? (
              <SignupPage />
            ) : (
              <Navigate
                to={landingPage}
                replace
              />
            )
          }
        />

        <Route
          element={
            <ProtectedLayout
              token={token}
              currentUser={currentUser}
              onLogout={handleLogout}
            />
          }
        >
          <Route
            path="/dashboard"
            element={<DashboardPage />}
          />

          <Route
            path="/users"
            element={<UsersPage />}
          />

          <Route
            path="/deployments"
            element={<DeploymentsPage />}
          />

          <Route
            path="/incidents"
            element={<IncidentsPage />}
          />

          <Route
            path="/assistant"
            element={<HelpAssistantPage />}
          />

          <Route
            path="/settings"
            element={<SettingsPage />}
          />

          <Route
            path="/cloudops/faq"
            element={<FaqPage product="cloudops" />}
          />

          <Route
            path="/gameops"
            element={<GameOpsPage />}
          />

          <Route
            path="/game-launcher"
            element={<Navigate to="/gameops/game-launcher" replace />}
          />

          <Route
            path="/gameops/servers"
            element={<GameServersPage />}
          />

          <Route
            path="/gameops/reports"
            element={<PlayerReportsPage />}
          />

          <Route
            path="/gameops/updates"
            element={<GameUpdatesPage />}
          />

          <Route
            path="/gameops/analytics"
            element={<AnalyticsPage />}
          />

          <Route
            path="/gameops/faq"
            element={<FaqPage product="gameops" />}
          />

          <Route
            path="/gameops/code-of-conduct"
            element={<CodeOfConductLayout />}
          >
            <Route
              index
              element={
                <CodeOfConductOverviewPage />
              }
            />

            <Route
              path="rules"
              element={<GameRulesPage />}
            />

            <Route
              path="moderation"
              element={<ModeratorPoliciesPage />}
            />

            <Route
              path="enforcement"
              element={<EnforcementMatrixPage />}
            />

            <Route
              path="appeals"
              element={<AppealsPage />}
            />

            <Route
              path="history"
              element={<VersionHistoryPage />}
            />
          </Route>

          <Route
            path="/gameops/game-launcher"
            element={
              <GameLauncherLayout
                currentUserRole={currentUser?.role}
              />
            }
          >
            <Route
              index
              element={<PlayGamePage />}
            />

            <Route
              path="servers"
              element={
                <JumperServerManagerPage />
              }
            />

            <Route
              path="reports"
              element={
                <JumperPlayerReportsPage />
              }
            />

            <Route
              path="updates"
              element={
                <JumperGameUpdatesPage />
              }
            />

            <Route
              path="support"
              element={
                <GameSupportPage />
              }
            />

            <Route
              path="analytics"
              element={
                <JumperAnalyticsPage />
              }
            />
          </Route>
        </Route>

        <Route
          path="*"
          element={
            <Navigate
              to={
                token
                  ? landingPage
                  : "/login"
              }
              replace
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
