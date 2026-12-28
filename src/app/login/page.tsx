import { Suspense } from "react";
import { LoginView } from "@/components/LoginView";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#052621]" />
      }
    >
      <LoginView />
    </Suspense>
  );
}
