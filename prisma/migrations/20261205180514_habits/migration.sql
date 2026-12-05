-- CreateEnum
CREATE TYPE "measurement_type" AS ENUM ('BOOLEAN', 'COUNT', 'DURATION');

-- CreateEnum
CREATE TYPE "schedule_type" AS ENUM ('DAILY', 'WEEKDAYS', 'TIMES_PER_WEEK', 'EVERY_N_DAYS', 'MONTH_DAYS');

-- CreateTable
CREATE TABLE "habit" (
    "id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT NOT NULL,
    "measurement" "measurement_type" NOT NULL,
    "unit_label" TEXT,
    "increment_step" INTEGER NOT NULL DEFAULT 1,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "allow_late" BOOLEAN NOT NULL DEFAULT true,
    "allow_backfill" BOOLEAN NOT NULL DEFAULT true,
    "backfill_max_days" INTEGER,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "archived_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "habit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "habit_rule" (
    "id" UUID NOT NULL,
    "habit_id" UUID NOT NULL,
    "effective_from" DATE NOT NULL,
    "schedule_type" "schedule_type" NOT NULL,
    "weekdays" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "times_per_week" INTEGER,
    "interval_days" INTEGER,
    "anchor_date" DATE,
    "month_days" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "window_start_min" INTEGER,
    "window_end_min" INTEGER,
    "target" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "habit_rule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "habit_pause" (
    "id" UUID NOT NULL,
    "habit_id" UUID NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "habit_pause_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "check_in" (
    "id" UUID NOT NULL,
    "habit_id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    "local_date" DATE NOT NULL,
    "value" INTEGER NOT NULL,
    "completed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "check_in_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "habit_user_id_archived_at_sort_order_idx" ON "habit"("user_id", "archived_at", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "habit_rule_habit_id_effective_from_key" ON "habit_rule"("habit_id", "effective_from");

-- CreateIndex
CREATE INDEX "habit_pause_habit_id_start_date_idx" ON "habit_pause"("habit_id", "start_date");

-- CreateIndex
CREATE INDEX "check_in_user_id_local_date_idx" ON "check_in"("user_id", "local_date");

-- CreateIndex
CREATE UNIQUE INDEX "check_in_habit_id_local_date_key" ON "check_in"("habit_id", "local_date");

-- AddForeignKey
ALTER TABLE "habit" ADD CONSTRAINT "habit_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "habit_rule" ADD CONSTRAINT "habit_rule_habit_id_fkey" FOREIGN KEY ("habit_id") REFERENCES "habit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "habit_pause" ADD CONSTRAINT "habit_pause_habit_id_fkey" FOREIGN KEY ("habit_id") REFERENCES "habit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "check_in" ADD CONSTRAINT "check_in_habit_id_fkey" FOREIGN KEY ("habit_id") REFERENCES "habit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "check_in" ADD CONSTRAINT "check_in_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
