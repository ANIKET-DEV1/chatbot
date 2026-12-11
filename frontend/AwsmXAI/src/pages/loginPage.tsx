import { useState } from "react";
import axios from "axios";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { validateUsername, validateLoginPassword } from "../service/validation";
import type { LoginInput } from "../types/auth";
import AuthShowcase from "../components/authShowcase";
import ThemeToggle from "../components/themeToggle";
import { BrandMark, EyeIcon, EyeOffIcon } from "../components/icons";

export default function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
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
    <div className="auth-shell" id="login">
      <AuthShowcase
        headline="Your AI workspace, ready when you are."
        subtext="Sign in to access your saved threads, code snippets, and real-time streaming assistant."
      />

      <main className="auth-panel">
        <div className="auth-panel-top">
          <ThemeToggle />
        </div>
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <Link to="/" className="brand-link">
              <span className="brand-badge">
                <BrandMark className="brand-svg" />
              </span>
              <span className="brand-name">AwsmXAI</span>
            </Link>
          </div>

          <div className="auth-header">
            <h1 className="auth-title">Welcome back</h1>
            <p className="auth-subtitle">
              Sign in to continue your conversations
            </p>
          </div>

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
              <div className="input-with-toggle">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="form-input has-toggle"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOffIcon className="icon-16" />
                  ) : (
                    <EyeIcon className="icon-16" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="auth-footer">
            Don&apos;t have an account?{" "}
            <Link to="/register">Create one</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
