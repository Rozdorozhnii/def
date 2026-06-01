import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

// GET — returns paginated notes filtered by the caller's role + query params
//        (status, translation, page, limit). Backend handles all filtering.
export async function GET(req: NextRequest) {
  const cookieStore = await cookies();
  const qs = req.nextUrl.search; // includes leading "?" or empty

  const res = await fetch(`${process.env.NOTES_URL}/notes${qs}`, {
    headers: {
      "Content-Type": "application/json",
      cookie: cookieStore.toString(),
    },
    cache: "no-store",
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

// POST — creates a new draft article (AUTHOR / ADMIN only)
export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const body = await req.json();

  const res = await fetch(`${process.env.NOTES_URL}/notes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      cookie: cookieStore.toString(),
    },
    cache: "no-store",
    body: JSON.stringify(body),
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
