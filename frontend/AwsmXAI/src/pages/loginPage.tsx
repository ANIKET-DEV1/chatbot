import { useState } from "react";
import authService from "../services/authService";
import {useNavigate} from "react-router-dom";
import { validateUsername,validateLoginPassword ,validatePassword} from "../service/validation";
import type { LoginInput } from "../types/auth";

export default function LoginPage() {
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
    const handleSubmit=async (e: React.FormEvent<HTMLFormElement>) =>{
        e.preventDefault(); 
        setError(null);
        setLoading(true);
        
        const payload: LoginInput = { username, password };
        try {
            const data = await authService.login(payload);
            
                // TODO: navigate to "/chat" (e.g., useNavigate() from react-router-dom)
            } catch (err: unknown) {
            const message =
                err instanceof Error ? err.message : "Invalid username or password";
            setError(message);
            } finally {
            setLoading(false);
            }

    }
  return (<>
    <div class="login">
        <h2>Login</h2><br></br>
        <form name="loginform" id="loginform" onSubmit={handleSubmit}>
            Username:<input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            minLength={2}
            maxLength={20}
            required
          /><br></br>
            Password:<input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
            />
            <button type="submit" disabled={loading}>
                    {loading ? "Logging in..." : "Login"}
            </button>
            { error && <p style={{ color: "red" }}>{error}</p> };
        </form>
    </div>
  </>)
}
