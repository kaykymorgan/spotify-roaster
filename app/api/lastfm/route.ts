import { NextResponse, type NextRequest } from "next/server";
import { getLastfmProfile, LastfmError } from "@/lib/lastfm";

export async function GET(request: NextRequest) {
  try {
    const profile = await getLastfmProfile(
      request.nextUrl.searchParams.get("user") ?? "",
    );
    return NextResponse.json(profile, {
      headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=60" },
    });
  } catch (err) {
    const error = err instanceof LastfmError ? err : new LastfmError("API_ERROR");
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.status },
    );
  }
}
