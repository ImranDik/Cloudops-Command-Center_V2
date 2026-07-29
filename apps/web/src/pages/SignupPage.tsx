import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signup } from "../services/api";
import {
  PASSWORD_MIN_LENGTH,
  passwordPolicySummary,
  validatePassword,
} from "../utils/passwordPolicy";
import {
  APP_ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  type AppRole,
} from "../utils/roles";

export default function SignupPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<AppRole>("user");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (
    event: React.SyntheticEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    const cleanUsername = username.trim();
    const cleanEmail = email.trim();

    if (!cleanUsername || !cleanEmail || !password) {
      setError("Please complete all required fields.");
      return;
    }

    const passwordError = validatePassword(
      password,
      cleanUsername,
      cleanEmail
    );
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (loading) return;

    setLoading(true);
    try {
      await signup(cleanUsername, cleanEmail, password, role);
      navigate("/login", {
        state: {
          message: "Account created successfully. You can now sign in.",
        },
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to create account."
      );
    } finally {
      setLoading(false);
    }
  };

  const fieldStyle = {
    width: "100%",
    padding: "12px",
    marginBottom: "16px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    boxSizing: "border-box" as const,
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0f172a",
        padding: "24px",
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: "100%",
          maxWidth: "420px",
          padding: "32px",
          borderRadius: "16px",
          background: "#ffffff",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.25)",
        }}
      >
        <h1 style={{ marginTop: 0, marginBottom: "8px" }}>
          Create Account
        </h1>

        <p style={{ marginTop: 0, color: "#64748b" }}>
          Sign up for CloudOps Command Center
        </p>

        <div
          style={{
            marginBottom: "18px",
            padding: "12px",
            borderRadius: "8px",
            background: "#eff6ff",
            color: "#1e3a8a",
            fontSize: "13px",
            lineHeight: 1.45,
          }}
        >
          <strong>Live demo:</strong> role selection is enabled so each access
          level can be demonstrated. In production, an administrator should
          assign privileged roles.
        </div>

        {error && (
          <div
            role="alert"
            style={{
              marginBottom: "16px",
              padding: "12px",
              borderRadius: "8px",
              background: "#fee2e2",
              color: "#b91c1c",
            }}
          >
            {error}
          </div>
        )}

        <label htmlFor="username" style={{ display: "block", marginBottom: "6px" }}>
          Username
        </label>
        <input
          id="username"
          type="text"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          required
          style={fieldStyle}
        />

        <label htmlFor="email" style={{ display: "block", marginBottom: "6px" }}>
          Email
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
          style={fieldStyle}
        />

        <label htmlFor="password" style={{ display: "block", marginBottom: "6px" }}>
          Password
        </label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          aria-describedby="password-requirements"
          required
          style={{ ...fieldStyle, marginBottom: "8px" }}
        />
        <p
          id="password-requirements"
          style={{
            margin: "0 0 16px",
            color: "#475569",
            fontSize: "13px",
            lineHeight: 1.45,
          }}
        >
          {passwordPolicySummary}
        </p>

        <label
          htmlFor="confirmPassword"
          style={{ display: "block", marginBottom: "6px" }}
        >
          Confirm Password
        </label>
        <input
          id="confirmPassword"
          type="password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          required
          style={{ ...fieldStyle, marginBottom: "20px" }}
        />

        <label htmlFor="role" style={{ display: "block", marginBottom: "6px" }}>
          Account role
        </label>
        <select
          id="role"
          value={role}
          onChange={(event) => setRole(event.target.value as AppRole)}
          style={{ ...fieldStyle, marginBottom: "8px", background: "#ffffff" }}
        >
          {APP_ROLES.map((roleOption) => (
            <option key={roleOption} value={roleOption}>
              {ROLE_LABELS[roleOption]}
            </option>
          ))}
        </select>
        <p
          style={{
            margin: "0 0 20px",
            color: "#475569",
            fontSize: "13px",
            lineHeight: 1.45,
          }}
        >
          {ROLE_DESCRIPTIONS[role]}
        </p>

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "12px",
            border: 0,
            borderRadius: "8px",
            background: "#2563eb",
            color: "#ffffff",
            fontWeight: 700,
            cursor: loading ? "not-allowed" : "pointer",
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? "Creating Account..." : "Create Account"}
        </button>

        <p style={{ marginBottom: 0, textAlign: "center" }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
