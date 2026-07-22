import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";

import DashboardPage from "./pages/DashboardPage";
import UsersPage from "./pages/UsersPage";

import DeploymentsPage from "./pages/DeploymentsPage";
import IncidentsPage from "./pages/IncidentsPage";

import SettingsPage from "./pages/SettingsPage";
import GameOpsPage from "./pages/GameOpsPage";

import type { User } from "./types/user";
import GameUpdatesPage from "./pages/GameUpdatesPage";

import GameServersPage from "./pages/GameServersPage";
import GameLauncherPage from "./pages/GameLauncherPage";

import SignupPage from "./pages/SignupPage";
import { getAppSettings } from "./services/settingsStorage";

import PlayerReportsPage from "./pages/PlayerReportsPage";
import CodeOfConductLayout from "./pages/CodeOfConduct/CodeOfConductLayout";

import CodeOfConductOverviewPage from "./pages/CodeOfConduct/OverviewPage";
import GameRulesPage from "./pages/CodeOfConduct/GameRulesPage";

import ModeratorPoliciesPage from "./pages/CodeOfConduct/ModeratorPoliciesPage";
import EnforcementMatrixPage from "./pages/CodeOfConduct/EnforcementMatrixPage";

import AppealsPage from "./pages/CodeOfConduct/AppealsPage";
import VersionHistoryPage from "./pages/CodeOfConduct/VersionHistoryPage";

import AnalyticsPage from "./pages/AnalyticsPage";

function App() {
  const savedUser = localStorage.getItem("current_user");
  const landingPage = getAppSettings().account.defaultLandingPage;

  const [token, setToken] = useState(
    localStorage.getItem("access_token") || ""
  );

  const [currentUser, setCurrentUser] = useState<User | null>(
    savedUser ? JSON.parse(savedUser) : null
  );

  function handleLogin(token: string, user: User) {
    localStorage.setItem("access_token", token);
    localStorage.setItem("current_user", JSON.stringify(user));

    setToken(token);
    setCurrentUser(user);
  }

  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("current_user");

    setToken("");
    setCurrentUser(null);
  }

  function protectedPage(page: React.ReactNode) {
    return token ? page : <Navigate to="/login" />;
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
              <Navigate to={landingPage} />
            )
          }
        />

        <Route
          path="/signup"
          element={
            !token ? (
              <SignupPage />
            ) : (
              <Navigate to={landingPage} />
            )
          }
        />

        <Route
          element={protectedPage(
            <Layout
              currentUserName={currentUser?.username || "admin"}
              onLogout={handleLogout}
            />
          )}
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/deployments" element={<DeploymentsPage />} />
          <Route path="/incidents" element={<IncidentsPage />} />
          <Route path="/game-launcher" element={<GameLauncherPage />} />
          <Route path="/gameops" element={<GameOpsPage />} />
          <Route path="/gameops/servers" element={<GameServersPage />} />
          <Route path="/gameops/reports" element={<PlayerReportsPage />} />
          <Route path="/gameops/updates" element={<GameUpdatesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/gameops/analytics" element={<AnalyticsPage />} />
        </Route>

        <Route
          path="/gameops/code-of-conduct"
          element={<CodeOfConductLayout />}
        >
          <Route index element={<CodeOfConductOverviewPage />} />
          <Route path="rules" element={<GameRulesPage />} />
          <Route path="moderation" element={<ModeratorPoliciesPage />} />
          <Route path="enforcement" element={<EnforcementMatrixPage />} />
          <Route path="appeals" element={<AppealsPage />} />
          <Route path="history" element={<VersionHistoryPage />} />
        </Route>
          <Route path="/settings" element={<SettingsPage />} />
        <Route
          path="*"
          element={<Navigate to={token ? landingPage : "/login"} />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;