"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { NotesFilters } from "./NotesFilters";

function NotesFiltersSkeleton() {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="h-9 w-36 rounded bg-gray-200 animate-pulse" />
      <div className="h-9 w-36 rounded bg-gray-200 animate-pulse" />
      <div className="h-4 w-20 rounded bg-gray-200 animate-pulse" />
    </div>
  );
}

export function NotesFiltersClient(
  props: ComponentProps<typeof NotesFilters>,
) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <NotesFiltersSkeleton />;
  return <NotesFilters {...props} />;
}
