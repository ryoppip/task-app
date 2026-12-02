import { LocalImportCard } from "@/components/account/local-import-card";
import { GoalCharacters } from "@/components/home/goal-characters";
import { LevelSection } from "@/components/home/level-section";
import { UpcomingTasks } from "@/components/home/upcoming-tasks";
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
        <LocalImportCard />
        <GoalCharacters />
        <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
          <TodayHabits />
          <div className="space-y-5">
            <UpcomingTasks />
            <LevelSection />
            <WeekProgressSection />
          </div>
        </div>
      </div>
    </>
  );
}
