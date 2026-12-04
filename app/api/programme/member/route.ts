import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { programmeOpen } from "@/lib/programme/gate";
import { hasPlace } from "@/lib/programme/groups";

// Tells the website menu whether the signed-in person has a 陪你读书 place (paid and approved), or is the admin.
// Always "no" while the programme is closed. Only the yes/no answer is returned.
export async function GET() {
  let member = false;
  if (programmeOpen()) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: p } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      member = p?.role === "admin" || (await hasPlace(user.id));
    }
  }
  return NextResponse.json({ member }, { headers: { "Cache-Control": "private, no-store" } });
}
