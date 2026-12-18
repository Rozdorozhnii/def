"use client";

import { useFormatter } from "next-intl";

interface Props {
  value: string | Date;
  className?: string;
}

// Renders relative time ("2 hours ago") with absolute ISO datetime in the
// native tooltip + aria-label so sighted and screen-reader users see both.
export function RelativeTime({ value, className }: Props) {
  const format = useFormatter();
  const date = typeof value === "string" ? new Date(value) : value;
  const absolute = date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <time
      dateTime={date.toISOString()}
      title={absolute}
      aria-label={absolute}
      className={className}
      suppressHydrationWarning
    >
      {format.relativeTime(date, new Date())}
    </time>
  );
}
