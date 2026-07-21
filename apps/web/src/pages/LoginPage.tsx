import { useState } from "react";
import { login } from "../services/api";
import { Link } from "react-router-dom";

interface LoginPageProps {
  onLogin: (token: string, user: any) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    try {
      const data = await login(username, password);

      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("current_user", JSON.stringify(data.user));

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

      <form onSubmit={handleSubmit}>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username"
        />

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
        />

        <button type="submit">
          Sign In
        </button>
      </form>

      <p
        style={{
          marginTop: "16px",
          marginBottom: 0,
          textAlign: "center",
        }}
      >
        Don&apos;t have an account?{" "}
        <Link to="/signup">Create account</Link>
      </p>

      <p>{message}</p>
    </main>
  );
}
