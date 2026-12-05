import { connection } from "next/server";
import { db } from "@/lib/db";

const noStore = { "Cache-Control": "no-store" };

/** 200 when the app can reach the database, 503 otherwise. Details go to the server log only. */
export async function GET() {
  await connection();
  try {
    await db().$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" }, { headers: noStore });
  } catch (error) {
    console.error("Health check failed", error);
    return Response.json({ status: "unavailable" }, { status: 503, headers: noStore });
  }
}
