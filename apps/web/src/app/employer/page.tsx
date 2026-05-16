import { DashboardRoute } from "@/components/layout/dashboard-route";
import { EmployerDashboard } from "@/features/employer/employer-dashboard";
import { AuthGuard } from "@/features/auth";

export default function EmployerDashboardPage() {
  return (
    <DashboardRoute>
      <AuthGuard allowedRole="employer">
        <EmployerDashboard />
      </AuthGuard>
    </DashboardRoute>
  );
}
