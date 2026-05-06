import { NextResponse } from "next/server";

export const revalidate = 0;

export async function GET() {
  try {
    const res = await fetch(`${process.env.JARS_URL}/jars/stats/daily`, {
      cache: "no-store",
    });
    if (!res.ok) return NextResponse.json({ totalUah: 0 });
    return NextResponse.json(await res.json());
  } catch {
    return NextResponse.json({ totalUah: 0 });
  }
}
