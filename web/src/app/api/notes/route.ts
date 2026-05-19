import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = searchParams.get("page") ?? "1";
  const limit = searchParams.get("limit") ?? "20";

  const res = await fetch(
    `${process.env.NOTES_URL}/notes/published?page=${page}&limit=${limit}`,
    { headers: { "Content-Type": "application/json" } },
  );

  if (!res.ok) {
    return NextResponse.json({ data: [], total: 0 }, { status: res.status });
  }

  return NextResponse.json(await res.json());
}
