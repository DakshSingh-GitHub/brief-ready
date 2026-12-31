import React from "react";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { RequireAuth } from "@/components/RequireAuth";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth>
      <div className="mx-auto flex w-full max-w-[1520px] flex-1 flex-col lg:flex-row">
        <DashboardSidebar />
        <main className="min-w-0 flex-1 p-5 sm:p-6 lg:p-8">{children}</main>
      </div>
    </RequireAuth>
  );
}
