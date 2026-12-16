import type { NextRequest } from "next/server";
import { clickCallback } from "@/lib/server/payments";

/** Click SHOP API "complete" callback (application/x-www-form-urlencoded). */
export async function POST(req: NextRequest) {
  const form = new URLSearchParams(await req.text());
  return Response.json(await clickCallback(form, "complete"));
}
