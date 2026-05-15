import { AuthGuard } from "@/components/auth-guard";
import { RoleDashboard } from "@/components/role-dashboard";

export default function EmployerDashboardPage() {
  return (
    <AuthGuard allowedRole="employer">
      <RoleDashboard role="employer" />
    </AuthGuard>
  );
}

