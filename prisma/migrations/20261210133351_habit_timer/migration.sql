-- CreateTable
CREATE TABLE "habit_timer" (
    "habit_id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "habit_timer_pkey" PRIMARY KEY ("habit_id")
);

-- CreateIndex
CREATE INDEX "habit_timer_user_id_idx" ON "habit_timer"("user_id");

-- AddForeignKey
ALTER TABLE "habit_timer" ADD CONSTRAINT "habit_timer_habit_id_fkey" FOREIGN KEY ("habit_id") REFERENCES "habit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "habit_timer" ADD CONSTRAINT "habit_timer_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
