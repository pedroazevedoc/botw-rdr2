"use client";

import { useState, useSyncExternalStore } from "react";
import { ArrowUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const SCROLL_VISIBILITY_THRESHOLD_PX = 400;

function subscribeToScroll(onStoreChange: () => void) {
  window.addEventListener("scroll", onStoreChange, { passive: true });
  return () => window.removeEventListener("scroll", onStoreChange);
}

function getScrollVisibilitySnapshot() {
  return window.scrollY > SCROLL_VISIBILITY_THRESHOLD_PX;
}

function getServerScrollVisibilitySnapshot() {
  return false;
}

export function ScrollToTopButton() {
  const tNav = useTranslations("nav");
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);

  const isVisible = useSyncExternalStore(
    subscribeToScroll,
    getScrollVisibilitySnapshot,
    getServerScrollVisibilitySnapshot
  );

  const label = tNav("backToTop");

  function handleScrollToTop() {
    setIsTooltipOpen(false);

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  return (
    <div
      aria-hidden={!isVisible}
      className={cn(
        "fixed right-4 bottom-4 z-40 transition-all duration-200 sm:right-6 sm:bottom-6",
        isVisible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-2 opacity-0"
      )}
    >
      <Tooltip
        open={isVisible && isTooltipOpen}
        onOpenChange={(nextOpen) => setIsTooltipOpen(isVisible && nextOpen)}
      >
        <TooltipTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              onClick={handleScrollToTop}
              aria-label={label}
              tabIndex={isVisible ? 0 : -1}
              className="rounded-full bg-card/90 shadow-md backdrop-blur-sm"
            />
          }
        >
          <ArrowUp aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent side="left">{label}</TooltipContent>
      </Tooltip>
    </div>
  );
}
