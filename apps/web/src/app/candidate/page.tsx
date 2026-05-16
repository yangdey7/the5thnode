import { DashboardRoute } from "@/components/layout/dashboard-route";
import { AuthGuard } from "@/features/auth";
import { CandidateDashboard } from "@/features/candidate/candidate-dashboard";

export default function CandidateDashboardPage() {
  return (
    <DashboardRoute>
      <AuthGuard allowedRole="candidate">
        <CandidateDashboard />
      </AuthGuard>
    </DashboardRoute>
  );
}
