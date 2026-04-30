import { NextResponse } from "next/server";

export async function GET() {
  const res = await fetch(`${process.env.NOTES_URL}/notes/published`, {
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    return NextResponse.json([], { status: res.status });
  }

  const data = await res.json();
  return NextResponse.json(data);
}