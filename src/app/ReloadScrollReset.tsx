"use client";

import { useEffect } from "react";

export default function ReloadScrollReset() {
  useEffect(() => {
    const navigation =
      performance.getEntriesByType(
        "navigation"
      )[0] as PerformanceNavigationTiming | undefined;

    // Only reset scroll position on page refresh.
    if (navigation?.type !== "reload") {
      return;
    }

    const previousRestoration =
      window.history.scrollRestoration;

    window.history.scrollRestoration = "manual";

    // Remove section anchors after refresh.
    if (window.location.hash) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname +
          window.location.search
      );
    }

    let frame = 0;

    const resetScroll = () => {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant",
      });

      frame = window.requestAnimationFrame(() => {
        window.scrollTo({
          top: 0,
          left: 0,
          behavior: "instant",
        });

        frame = window.requestAnimationFrame(() => {
          window.history.scrollRestoration =
            previousRestoration;
        });
      });
    };

    if (document.readyState === "complete") {
      resetScroll();
    } else {
      window.addEventListener("load", resetScroll, {
        once: true,
      });
    }

    return () => {
      window.removeEventListener(
        "load",
        resetScroll
      );

      window.cancelAnimationFrame(frame);

      window.history.scrollRestoration =
        previousRestoration;
    };
  }, []);

  return null;
}