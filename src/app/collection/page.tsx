import type { Metadata } from "next";
import { CharacterCollection } from "@/components/collection/character-collection";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "コレクション" };

export default function CollectionPage() {
  return (
    <>
      <PageHeader
        title="コレクション"
        description="目標といっしょに育てたキャラクターです。"
      />
      <CharacterCollection />
    </>
  );
}
