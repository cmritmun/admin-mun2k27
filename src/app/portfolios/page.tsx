import { Suspense } from "react";
import { PortfoliosView } from "@/components/PortfoliosView";

export default function PortfoliosPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
      }
    >
      <PortfoliosView />
    </Suspense>
  );
}
