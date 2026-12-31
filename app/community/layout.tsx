import React from "react";
import { CommunityProvider } from "@/components/community/CommunityProvider";
import { CommunitySidebar } from "@/components/community/CommunitySidebar";
import { RequireAuth } from "@/components/RequireAuth";

export default function CommunityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth
      heading="Sign in to access the community"
      description="The BriefReady community feed, nested replies, following lists, and direct messages are available only after signing in."
    >
      <CommunityProvider>
        <div className="mx-auto flex w-full max-w-[1520px] flex-1 flex-col lg:flex-row">
          <CommunitySidebar />
          <main className="min-w-0 flex-1 p-5 sm:p-6 lg:p-8">{children}</main>
        </div>
      </CommunityProvider>
    </RequireAuth>
  );
}
