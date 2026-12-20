"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, setNavigating] = useState(false);

  useEffect(() => {
    // Navigation finished
    setNavigating(false);
  }, [pathname, searchParams]);

  useEffect(() => {
    function handleClick(e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (!link) return;
      const href = link.getAttribute("href");
      if (
        !href ||
        link.hasAttribute("download") ||
        link.hasAttribute("data-no-progress") ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        link.target === "_blank" ||
        e.defaultPrevented
      ) {
        return;
      }
      const destination = new URL(link.href, window.location.href);
      if (
        destination.origin === window.location.origin &&
        (destination.pathname !== pathname || destination.search !== window.location.search)
      ) {
        setNavigating(true);
      }
    }

    document.addEventListener("click", handleClick, { capture: true });
    return () => document.removeEventListener("click", handleClick, { capture: true });
  }, [pathname]);

  useEffect(() => {
    if (!navigating) return;
    // Clear feedback if navigation is cancelled or the destination fails to load.
    const timeout = window.setTimeout(() => setNavigating(false), 10000);
    return () => window.clearTimeout(timeout);
  }, [navigating]);

  if (!navigating) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[9999] h-1 overflow-hidden bg-transparent"
    >
      <div className="animate-nav-progress h-full w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-amber-500 shadow-sm shadow-blue-500/50" />
    </div>
  );
}
