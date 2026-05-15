import { DashboardRoute } from "@/components/layout/dashboard-route";
import { AdminDashboard } from "@/features/admin/admin-dashboard";
import { AuthGuard } from "@/features/auth";

export default function AdminDashboardPage() {
  return (
    <DashboardRoute>
      <AuthGuard allowedRole="admin">
        <AdminDashboard />
      </AuthGuard>
    </DashboardRoute>
  );
}
