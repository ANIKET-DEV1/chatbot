import { useState } from "react";
import axios from "axios";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import authService from "../service/authService";
import {
  PASSWORD_RULES,
  validateEmail,
  validatePassword,
  validateUsername,
} from "../service/validation";
import type { RegisterInput } from "../types/auth";
import AuthShowcase from "../components/authShowcase";
import ThemeToggle from "../components/themeToggle";
import { BrandMark, CheckIcon, EyeIcon, EyeOffIcon } from "../components/icons";

export default function RegisterPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirm, setShowConfirm] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  if (user) {
    return <Navigate to="/chat" replace />;
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const userErrors = validateUsername(username.trim());
    const emailErrors = validateEmail(email.trim());
    const passErrors = validatePassword(password);

    if (userErrors.length > 0) {
      setError(userErrors[0]);
      return;
    }
    if (emailErrors.length > 0) {
      setError(emailErrors[0]);
      return;
    }
    if (passErrors.length > 0) {
      setError(passErrors[0]);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match");
      return;
    }

    setLoading(true);
    const payload: RegisterInput = {
      username: username.trim(),
      email: email.trim(),
      password,
      confirm_password: confirmPassword,
    };

    try {
      await authService.register(payload);
      navigate("/login", { replace: true });
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        setError(typeof detail === "string" ? detail : "Registration failed");
      } else {
        setError(err instanceof Error ? err.message : "Registration failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell" id="register">
      <AuthShowcase
        headline="Start building with an intelligent partner."
        subtext="Create your free account to unlock streaming conversations, code assistance, and persistent thread history."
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
            <h1 className="auth-title">Create your account</h1>
            <p className="auth-subtitle">Get started with AwsmXAI in seconds</p>
          </div>

          <form
            name="registerform"
            id="registerform"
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
                placeholder="e.g. alex_dev"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                minLength={3}
                maxLength={20}
                autoComplete="username"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="email" className="form-label">
                Email
              </label>
              <input
                id="email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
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
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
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
              {password.length > 0 && (
                <ul className="rule-list">
                  {PASSWORD_RULES.map((rule) => {
                    const passed = rule.test(password);
                    return (
                      <li
                        key={rule.id}
                        className={`rule-item${passed ? " passed" : ""}`}
                      >
                        <span className="rule-icon">
                          {passed ? (
                            <CheckIcon className="icon-12" />
                          ) : (
                            <span className="rule-dot" />
                          )}
                        </span>
                        <span>{rule.msg}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="confirmPassword" className="form-label">
                Confirm Password
              </label>
              <div className="input-with-toggle">
                <input
                  id="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  className="form-input has-toggle"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                >
                  {showConfirm ? (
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
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
