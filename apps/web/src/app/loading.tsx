import { DashboardLoading } from "@/components/dashboard/api-state";

export default function Loading() {
  return (
    <main className="min-h-screen bg-brand-background p-6">
      <div className="mx-auto w-full max-w-[1440px]">
        <DashboardLoading />
      </div>
    </main>
  );
}
