import { useState } from "react";
import { Link } from "react-router-dom";
import { login } from "../services/api";
import { markStoredSessionCurrent } from "../services/portableSession";

interface LoginPageProps {
  onLogin: (token: string, user: any) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");

    try {
      const data = await login(username, password);

      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("current_user", JSON.stringify(data.user));
      markStoredSessionCurrent();

      onLogin(data.access_token, data.user);
    } catch (error) {
      if (error instanceof Error) {
        setMessage(error.message);
      } else {
        setMessage("Login failed");
      }
    }
  }

  return (
    <main>
      <h1>CloudOps Command Center</h1>

      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "14px",
          width: "100%",
          maxWidth: "420px",
        }}
      >
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Username"
        />

        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Password"
        />

        <button type="submit">Sign In</button>

        <p
          style={{
            margin: "4px 0 0",
            textAlign: "center",
          }}
        >
          Don&apos;t have an account?{" "}
          <Link to="/signup">Create account</Link>
        </p>
      </form>

      {message && (
        <p
          style={{
            marginTop: "16px",
            color: "#ef4444",
          }}
        >
          {message}
        </p>
      )}
    </main>
  );
}
