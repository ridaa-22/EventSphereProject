import { Navigate } from 'react-router-dom';
import { homePath } from './homePath';

export default function ProtectedRoute({ user, role, children }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== role) {
    return <Navigate to={homePath(user.role)} replace />;
  }
  return children;
}