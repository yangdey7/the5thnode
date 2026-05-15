import { AuthGuard } from "@/components/auth-guard";
import { RoleDashboard } from "@/components/role-dashboard";

export default function AdminDashboardPage() {
  return (
    <AuthGuard allowedRole="admin">
      <RoleDashboard role="admin" />
    </AuthGuard>
  );
}

