import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export function ProtectedRoute({ children }) {
  const { token, loading } = useAuth();
  if (loading) return <p>Checking session...</p>;
  if (!token) return <Navigate to="/login" replace />;
  return children;
}