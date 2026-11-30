import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isBetaTester } from "@/lib/programme/gate";

// Tells the homepage banner whether the signed-in person is a 陪你读书 beta tester (only while the programme is still closed).
// Only the yes/no answer is returned, never the list.
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const beta = user?.email ? await isBetaTester(user.email) : false;
  return NextResponse.json({ beta }, { headers: { "Cache-Control": "private, no-store" } });
}
