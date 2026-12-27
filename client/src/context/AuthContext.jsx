import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest } from "../api/request.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) return setLoading(false);
    apiRequest("/api/auth/me", { token })
      .then((d) => setUser(d.user))
      .catch(() => {
        localStorage.removeItem("token");
        setToken("");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  async function login(email, password) {
    const d = await apiRequest("/api/auth/login", { method: "POST", body: { email, password } });
    localStorage.setItem("token", d.token);
    setToken(d.token);
    setUser(d.user);
  }

  async function register(email, password) {
    const d = await apiRequest("/api/auth/register", { method: "POST", body: { email, password } });
    localStorage.setItem("token", d.token);
    setToken(d.token);
    setUser(d.user);
  }

  function logout() {
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ token, user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);