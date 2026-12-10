import { useState } from "react";
import axios from "axios";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { validateUsername, validateLoginPassword } from "../service/validation";
import type { LoginInput } from "../types/auth";

export default function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  if (user) {
    return <Navigate to="/chat" replace />;
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const userErrors = validateUsername(username.trim());
    const passErrors = validateLoginPassword(password);
    if (userErrors.length > 0 || passErrors.length > 0) {
      setError(userErrors[0] ?? passErrors[0]);
      return;
    }

    setLoading(true);
    const payload: LoginInput = { username: username.trim(), password };

    try {
      await login(payload);
      navigate("/chat", { replace: true });
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        setError(
          typeof detail === "string" ? detail : "Invalid username or password"
        );
      } else {
        setError(
          err instanceof Error ? err.message : "Invalid username or password"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page" id="login">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-logo">A</div>
          <span className="auth-brand-name">AwsmXAI</span>
        </div>

        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-subtitle">Sign in to continue your conversations</p>

        <form
          name="loginform"
          id="loginform"
          className="auth-form"
          onSubmit={handleSubmit}
        >
          <div className="form-field">
            <label htmlFor="username" className="form-label">
              Username
            </label>
            <input
              id="username"
              type="text"
              className="form-input"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={3}
              maxLength={20}
              autoComplete="username"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="password" className="form-label">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="auth-footer">
          Don&apos;t have an account? <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}
