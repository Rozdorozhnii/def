import { NextResponse } from "next/server";

export const revalidate = 0;

export async function GET() {
  try {
    const res = await fetch(`${process.env.JARS_URL}/jars/active`, {
      cache: "no-store",
    });
    if (!res.ok) return NextResponse.json(null, { status: res.status });
    const jar = await res.json();
    return NextResponse.json(jar);
  } catch {
    return NextResponse.json(null, { status: 503 });
  }
}
