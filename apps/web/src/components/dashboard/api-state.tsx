import { AlertCircle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AnalyticsSkeleton, CardSkeleton, TableSkeleton } from "@/components/ui/skeleton";

export function DashboardLoading() {
  return (
    <div className="grid gap-6">
      <AnalyticsSkeleton cards={4} />
      <Card>
        <CardContent className="p-6">
          <TableSkeleton columns={4} rows={5} />
        </CardContent>
      </Card>
    </div>
  );
}

export function DashboardError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="border-slate-200">
      <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Unable to load dashboard data</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{message}</p>
          </div>
        </div>
        {onRetry ? (
          <Button type="button" variant="outline" onClick={onRetry}>
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function AnalyticsLoadingGrid({ cards = 4 }: { cards?: number }) {
  return <AnalyticsSkeleton cards={cards} />;
}

export function CardLoadingGrid({ cards = 3 }: { cards?: number }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {Array.from({ length: cards }).map((_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
}
