import { DashboardRoute } from "@/components/layout/dashboard-route";
import { AuthGuard } from "@/features/auth";
import { InstitutionDashboard } from "@/features/institution/institution-dashboard";

export default function InstitutionDashboardPage() {
  return (
    <DashboardRoute>
      <AuthGuard allowedRole="institution">
        <InstitutionDashboard />
      </AuthGuard>
    </DashboardRoute>
  );
}
