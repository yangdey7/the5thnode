import { AuthGuard } from "@/components/auth-guard";
import { RoleDashboard } from "@/components/role-dashboard";

export default function InstitutionDashboardPage() {
  return (
    <AuthGuard allowedRole="institution">
      <RoleDashboard role="institution" />
    </AuthGuard>
  );
}

