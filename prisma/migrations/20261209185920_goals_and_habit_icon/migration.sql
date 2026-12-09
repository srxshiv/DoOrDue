-- CreateEnum
CREATE TYPE "goal_metric" AS ENUM ('COMPLETIONS', 'AMOUNT', 'CONSISTENCY', 'MANUAL');

-- AlterTable
ALTER TABLE "habit" ADD COLUMN     "icon" TEXT;

-- CreateTable
CREATE TABLE "goal" (
    "id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "metric" "goal_metric" NOT NULL,
    "target" INTEGER NOT NULL,
    "unit_label" TEXT,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "all_habits" BOOLEAN NOT NULL DEFAULT false,
    "manual_value" INTEGER NOT NULL DEFAULT 0,
    "paused_at" TIMESTAMPTZ(3),
    "completed_at" TIMESTAMPTZ(3),
    "archived_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goal_habit" (
    "goal_id" UUID NOT NULL,
    "habit_id" UUID NOT NULL,

    CONSTRAINT "goal_habit_pkey" PRIMARY KEY ("goal_id","habit_id")
);

-- CreateIndex
CREATE INDEX "goal_user_id_archived_at_idx" ON "goal"("user_id", "archived_at");

-- CreateIndex
CREATE INDEX "goal_habit_habit_id_idx" ON "goal_habit"("habit_id");

-- AddForeignKey
ALTER TABLE "goal" ADD CONSTRAINT "goal_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_habit" ADD CONSTRAINT "goal_habit_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "goal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_habit" ADD CONSTRAINT "goal_habit_habit_id_fkey" FOREIGN KEY ("habit_id") REFERENCES "habit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
