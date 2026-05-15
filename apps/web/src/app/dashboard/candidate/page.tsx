import { AuthGuard } from "@/components/auth-guard";
import { RoleDashboard } from "@/components/role-dashboard";

export default function CandidateDashboardPage() {
  return (
    <AuthGuard allowedRole="candidate">
      <RoleDashboard role="candidate" />
    </AuthGuard>
  );
}

