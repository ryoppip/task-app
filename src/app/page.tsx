import { EmptySection } from "@/components/home/empty-section";
import { GoalCharacters } from "@/components/home/goal-characters";
import { LevelSection } from "@/components/home/level-section";
import { TodayHabits } from "@/components/home/today-habits";
import { WeekProgressSection } from "@/components/home/week-progress";
import { PageHeader } from "@/components/layout/page-header";

export default function HomePage() {
  return (
    <>
      <PageHeader
        title="ホーム"
        description="毎日の積み重ねが、自分を変える。"
      />
      <div className="space-y-5">
        <GoalCharacters />
        <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
          <TodayHabits />
          <div className="space-y-5">
            <LevelSection />
            <WeekProgressSection />
            <EmptySection
              title="チャレンジ"
              message="進行中のチャレンジはありません。"
              note="30日・60日・90日のチャレンジを STEP 4 で追加します。"
            />
          </div>
        </div>
      </div>
    </>
  );
}
