"use client";

import { useLinkStatus } from "next/link";

export function LinkSpinner() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span
      aria-label="Loading"
      role="status"
      className="inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
    />
  ) : null;
}
