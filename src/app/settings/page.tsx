import type { Metadata } from "next";
import { AccountSection } from "@/components/account/account-section";
import { LocalImportCard } from "@/components/account/local-import-card";
import { PageHeader } from "@/components/layout/page-header";
import { ProfileSection } from "@/components/settings/profile-section";

export const metadata: Metadata = { title: "設定" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="設定" />
      <div className="space-y-5">
        <LocalImportCard />
        <ProfileSection />
        <AccountSection />
      </div>
    </>
  );
}
