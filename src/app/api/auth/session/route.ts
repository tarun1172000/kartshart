import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ authenticated: false, role: null, name: null });
    }
    return NextResponse.json({
      authenticated: true,
      role: user.role,
      name: user.name,
    });
  } catch {
    return NextResponse.json({ authenticated: false, role: null, name: null });
  }
}
