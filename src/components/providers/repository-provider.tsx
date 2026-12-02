"use client";

import { createContext, useEffect, useState, type ReactNode } from "react";
import { QueryStore } from "@/lib/query/query-store";
import { createRepositories } from "@/lib/repositories";
import type { Repositories } from "@/lib/repositories/types";

interface RepositoryContextValue {
  repositories: Repositories;
  queryStore: QueryStore;
}

export const RepositoryContext = createContext<RepositoryContextValue | null>(
  null,
);

/**
 * userId が変わったら(ログインし直したら)、key を変えて作り直すこと。
 * 前のユーザーの取得結果を残さないため
 */
export function RepositoryProvider({
  userId,
  children,
}: {
  userId: string | null;
  children: ReactNode;
}) {
  const [value] = useState<RepositoryContextValue>(() => {
    const repositories = createRepositories(userId);
    return { repositories, queryStore: new QueryStore(repositories) };
  });

  useEffect(
    () =>
      value.repositories.subscribeExternalChanges(() => {
        void value.queryStore.invalidate();
      }),
    [value],
  );

  return <RepositoryContext value={value}>{children}</RepositoryContext>;
}
