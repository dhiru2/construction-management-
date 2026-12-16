import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json({ address: "" }, { status: 400 });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&addressdetails=1`,
      {
        headers: {
          "User-Agent": "ConstructionManagementApp/1.0 (field-leads)",
          "Accept-Language": "en",
        },
        signal: controller.signal,
        cache: "no-store",
      },
    );
    clearTimeout(timer);
    if (!res.ok) {
      return NextResponse.json({ address: "" });
    }
    const data = (await res.json()) as { display_name?: string };
    return NextResponse.json({ address: typeof data.display_name === "string" ? data.display_name : "" });
  } catch {
    return NextResponse.json({ address: "" });
  }
}
