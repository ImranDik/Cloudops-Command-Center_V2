import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import type { User } from "./types/user";

function App() {
  const [token, setToken] = useState(localStorage.getItem("access_token") || "");
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  function handleLogin(token: string, user: User) {
    setToken(token);
    setCurrentUser(user);
  }

  function handleLogout() {
    localStorage.removeItem("access_token");
    setToken("");
    setCurrentUser(null);
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={!token ? <LoginPage onLogin={handleLogin} /> : <Navigate to="/dashboard" />}
        />

        <Route
          path="/dashboard"
          element={
            token ? (
              <DashboardPage currentUser={currentUser} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />

        <Route path="*" element={<Navigate to={token ? "/dashboard" : "/login"} />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;