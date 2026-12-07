import type { Metadata } from "next";
import { AccountSection } from "@/components/account/account-section";
import { DeleteAccountSection } from "@/components/account/delete-account-section";
import { LocalModeNote } from "@/components/account/local-mode-note";
import { TwoFactorSection } from "@/components/account/two-factor-section";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "設定" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="設定" />
      <div className="space-y-5">
        <LocalModeNote />
        <AccountSection />
        <TwoFactorSection />
        <DeleteAccountSection />
      </div>
    </>
  );
}
