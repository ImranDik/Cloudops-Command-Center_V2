import { useState } from "react";
import LoginPage from "./pages/LoginPage";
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

  if (!token) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <main>
      <h1>CloudOps Command Center</h1>
      <p>Welcome {currentUser?.username || "back"}</p>

      <button onClick={handleLogout}>
        Logout
      </button>
    </main>
  );
}

export default App;