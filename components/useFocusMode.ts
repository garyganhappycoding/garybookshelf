"use client";

import { useEffect } from "react";

// While `active`, the phone bottom bar is hidden (see globals.css), for screens where leaving by accident would lose work.
export function useFocusMode(active: boolean) {
  useEffect(() => {
    if (!active) return;
    document.body.dataset.focus = "1";
    return () => {
      delete document.body.dataset.focus;
    };
  }, [active]);
}
