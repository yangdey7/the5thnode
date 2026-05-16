import { AlertCircle } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function DashboardLoading() {
  return (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <Card key={item}>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="mt-4 h-8 w-16" />
              <Skeleton className="mt-3 h-4 w-44" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="p-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-5 h-48 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

export function DashboardError({ message }: { message: string }) {
  return (
    <Card className="border-slate-200">
      <CardContent className="flex gap-4 p-6">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-950">Backend connection needed</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{message}</p>
        </div>
      </CardContent>
    </Card>
  );
}
