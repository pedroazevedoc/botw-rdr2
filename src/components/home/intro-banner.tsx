"use client";

import { useSyncExternalStore } from "react";
import {
  BookOpenCheck,
  Compass,
  HardDrive,
  Info,
  ListChecks,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { QuickSyncDialog } from "@/components/shared/quick-sync-dialog";

const INTRO_STORAGE_KEY = "botw-rdr2-intro-dismissed";
const INTRO_CHANGE_EVENT = "botw-rdr2-intro-change";

type IntroState = "loading" | "visible" | "dismissed";

function subscribeIntroState(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === INTRO_STORAGE_KEY) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(INTRO_CHANGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(INTRO_CHANGE_EVENT, onStoreChange);
  };
}

function getIntroSnapshot(): IntroState {
  try {
    return window.localStorage.getItem(INTRO_STORAGE_KEY) === "1"
      ? "dismissed"
      : "visible";
  } catch {
    return "visible";
  }
}

function getIntroServerSnapshot(): IntroState {
  return "loading";
}

function setIntroDismissed(dismissed: boolean): void {
  try {
    if (dismissed) {
      window.localStorage.setItem(INTRO_STORAGE_KEY, "1");
    } else {
      window.localStorage.removeItem(INTRO_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode failures gracefully.
  }

  window.dispatchEvent(new Event(INTRO_CHANGE_EVENT));
}

export function IntroBanner() {
  const tIntro = useTranslations("home.intro");
  const introState = useSyncExternalStore(
    subscribeIntroState,
    getIntroSnapshot,
    getIntroServerSnapshot
  );

  if (introState === "loading") {
    return <Skeleton className="h-9 w-52 rounded-md" />;
  }

  if (introState === "dismissed") {
    return (
      <div className="flex justify-end">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setIntroDismissed(false)}
          aria-expanded={false}
        >
          <Info data-icon="inline-start" aria-hidden="true" />
          <span>{tIntro("showIntroTooltip")}</span>
        </Button>
      </div>
    );
  }

  return (
    <Card className="border-primary/25 bg-card/90">
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            <Compass data-icon="inline-start" aria-hidden="true" />
            <span>{tIntro("badge")}</span>
          </Badge>
        </div>

        <CardAction>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setIntroDismissed(true)}
            aria-label={tIntro("dismissButton")}
          >
            <X aria-hidden="true" />
          </Button>
        </CardAction>

        <CardTitle className="font-serif text-lg sm:text-xl">
          {tIntro("subtitle")}
        </CardTitle>
        <CardDescription className="max-w-3xl text-sm leading-relaxed">
          {tIntro("description")}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <Separator />

        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
            <BookOpenCheck className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{tIntro("howItWorksTitle")}</span>
          </p>

          <ol className="grid gap-2 text-sm text-foreground/90 md:grid-cols-3">
            <li className="rounded-md border border-border bg-background/60 px-3 py-2 leading-relaxed">
              {tIntro("step1")}
            </li>
            <li className="rounded-md border border-border bg-background/60 px-3 py-2 leading-relaxed">
              {tIntro("step2")}
            </li>
            <li className="rounded-md border border-border bg-background/60 px-3 py-2 leading-relaxed">
              {tIntro("step3")}
            </li>
          </ol>
        </div>

        <div className="flex flex-col gap-3 rounded-md border border-primary/25 bg-primary/5 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-semibold text-foreground">
              {tIntro("existingProgressTitle")}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {tIntro("existingProgressHint")}
            </p>
          </div>
          <QuickSyncDialog
            trigger={
              <Button type="button" size="sm" className="shrink-0">
                <ListChecks data-icon="inline-start" aria-hidden="true" />
                <span>{tIntro("existingProgressCta")}</span>
              </Button>
            }
          />
        </div>
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
          <HardDrive
            className="mt-0.5 size-3.5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>{tIntro("storageNote")}</span>
        </p>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIntroDismissed(true)}
          aria-expanded={true}
        >
          <span>{tIntro("dismissButton")}</span>
        </Button>
      </CardFooter>
    </Card>
  );
}
