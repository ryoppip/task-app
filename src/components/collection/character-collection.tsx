"use client";

import { Crown } from "lucide-react";
import Link from "next/link";
import { Character } from "@/components/character/character";
import { CharacterFigure } from "@/components/character/character-figure";
import { Card } from "@/components/ui/card";
import { useRecords } from "@/hooks/use-records";
import { getAnimalBook, getCollection } from "@/lib/domain/collection";
import { toErrorMessage } from "@/lib/repositories/errors";

/** 目標といっしょに育てたキャラクターと、動物の図鑑 */
export function CharacterCollection() {
  const { data, error } = useRecords();

  if (error) {
    return (
      <p role="alert" className="text-sm text-danger">
        {toErrorMessage(error)}
      </p>
    );
  }
  if (!data) return <p className="text-sm text-muted">読み込み中…</p>;

  const entries = getCollection(data.goals, data.habits, data.logs);
  const book = getAnimalBook(entries);
  const metCount = book.filter((item) => item.best !== null).length;

  return (
    <div className="space-y-5">
      <Card title={`育てたキャラクター(${entries.length}体)`}>
        {entries.length === 0 ? (
          <p className="text-sm">
            目標を決めると、その目標といっしょに育つキャラクターがここに並びます。{" "}
            <Link
              href="/habits"
              className="font-semibold text-primary-strong underline-offset-4 hover:underline"
            >
              目標を決める
            </Link>
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {entries.map(({ goal, growth, finished }) => {
              const isFinal = growth.next === null;
              return (
                <li
                  key={goal.id}
                  className="flex flex-col items-center rounded-control bg-background px-2 pt-3 pb-4 text-center"
                >
                  <Character
                    characterId={goal.characterId}
                    bodyType={goal.bodyType}
                    growth={growth}
                    className="h-36 w-auto max-w-full sm:h-44"
                  />
                  <p className="mt-2 flex items-center gap-1 font-bold">
                    {isFinal && (
                      <Crown aria-label="最終形" className="size-4 text-primary-strong" />
                    )}
                    {growth.current.labels[goal.bodyType]}
                  </p>
                  <p className="w-full truncate text-sm">{goal.name}</p>
                  <p className="text-xs text-muted">
                    {finished ? "終えた目標" : "育成中"}・達成 {growth.achievedDays}日
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card title={`どうぶつ図鑑(${metCount} / ${book.length})`}>
        <p className="-mt-2 mb-4 text-sm text-muted">
          目標を決めるときに選んだ動物が、図鑑にのります。
        </p>
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {book.map(({ characterId, name, best, count }) => (
            <li
              key={characterId}
              className="flex flex-col items-center rounded-control bg-background px-1 pt-2 pb-2 text-center"
            >
              {best ? (
                <CharacterFigure
                  characterId={characterId}
                  bodyType={best.goal.bodyType}
                  bodyProgress={best.growth.bodyProgress}
                  label={`${name}。いちばん育った姿は「${best.growth.current.labels[best.goal.bodyType]}」`}
                  className="h-16 w-auto"
                />
              ) : (
                <CharacterFigure
                  characterId={characterId}
                  bodyType="slim"
                  bodyProgress={0}
                  className="h-16 w-auto opacity-25 brightness-0"
                />
              )}
              <p className="mt-1 text-xs font-semibold whitespace-nowrap">
                {best ? name : "???"}
              </p>
              <p className="text-[0.6875rem] text-muted">
                {best ? `${count}体` : "まだ"}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
