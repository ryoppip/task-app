import type { Metadata } from "next";
import { AccountSection } from "@/components/account/account-section";
import { DeleteAccountSection } from "@/components/account/delete-account-section";
import { TwoFactorSection } from "@/components/account/two-factor-section";
import { PageHeader } from "@/components/layout/page-header";
import { ProfileSection } from "@/components/settings/profile-section";

export const metadata: Metadata = { title: "設定" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="設定" />
      <div className="space-y-5">
        <ProfileSection />
        <AccountSection />
        <TwoFactorSection />
        <DeleteAccountSection />
      </div>
    </>
  );
}
