import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EEF6FF] text-sm text-[#722F37] font-medium">
        Checking session...
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return children;
}
