"use client";

import { useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  Compass,
  Database,
  HardDrive,
  Info,
  ListChecks,
  Sparkles,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useProgressStore } from "@/store/use-progress-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { BackupSheet } from "@/components/layout/backup-sheet";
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

function markIntroDismissed(): void {
  try {
    window.localStorage.setItem(INTRO_STORAGE_KEY, "1");
  } catch {
    // Ignore storage quota / privacy mode failures gracefully.
  }

  window.dispatchEvent(new Event(INTRO_CHANGE_EVENT));
}

export function WelcomeDialog() {
  const tHome = useTranslations("home");
  const tWelcome = useTranslations("home.welcome");

  const introState = useSyncExternalStore(
    subscribeIntroState,
    getIntroSnapshot,
    getIntroServerSnapshot
  );

  const hasHydrated = useProgressStore((state) => state.hasHydrated);
  const completedCount = useProgressStore(
    (state) => state.completedRecipeIds.length
  );
  const trackedMaterialsCount = useProgressStore(
    (state) => Object.keys(state.materials).length
  );

  const [manualOpen, setManualOpen] = useState(false);
  const [quickSyncOpen, setQuickSyncOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);

  const hasExistingProgress = completedCount > 0 || trackedMaterialsCount > 0;
  const shouldAutoOpen =
    hasHydrated && introState === "visible" && !hasExistingProgress;
  const open = manualOpen || shouldAutoOpen;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      markIntroDismissed();
      setManualOpen(false);
    } else {
      setManualOpen(true);
    }
  };

  const handleChooseQuickSync = () => {
    markIntroDismissed();
    setManualOpen(false);
    setQuickSyncOpen(true);
  };

  const handleChooseBackup = () => {
    markIntroDismissed();
    setManualOpen(false);
    setBackupOpen(true);
  };

  const handleChooseFreshStart = () => {
    markIntroDismissed();
    setManualOpen(false);
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="lg"
        onClick={() => setManualOpen(true)}
      >
        <Info data-icon="inline-start" aria-hidden="true" />
        <span>{tHome("howItWorksButton")}</span>
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader className="gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">
                <Compass data-icon="inline-start" aria-hidden="true" />
                <span>{tWelcome("badge")}</span>
              </Badge>
            </div>
            <DialogTitle className="text-xl">{tWelcome("title")}</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed">
              {tWelcome("description")}
            </DialogDescription>
          </DialogHeader>

          <ItemGroup className="gap-2">
            <Item
              variant="outline"
              className="cursor-pointer transition-colors hover:border-primary/40 hover:bg-accent/50"
              render={
                <button
                  type="button"
                  onClick={handleChooseQuickSync}
                  className="w-full text-left"
                />
              }
            >
              <ItemMedia variant="icon">
                <ListChecks className="text-primary" aria-hidden="true" />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{tWelcome("optionSyncTitle")}</ItemTitle>
                <ItemDescription className="text-xs leading-relaxed">
                  {tWelcome("optionSyncDescription")}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <ArrowRight
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </ItemActions>
            </Item>

            <Item
              variant="outline"
              className="cursor-pointer transition-colors hover:border-primary/40 hover:bg-accent/50"
              render={
                <button
                  type="button"
                  onClick={handleChooseBackup}
                  className="w-full text-left"
                />
              }
            >
              <ItemMedia variant="icon">
                <Database className="text-primary" aria-hidden="true" />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{tWelcome("optionBackupTitle")}</ItemTitle>
                <ItemDescription className="text-xs leading-relaxed">
                  {tWelcome("optionBackupDescription")}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <ArrowRight
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </ItemActions>
            </Item>

            <Item
              variant="outline"
              className="cursor-pointer transition-colors hover:border-primary/40 hover:bg-accent/50"
              render={
                <button
                  type="button"
                  onClick={handleChooseFreshStart}
                  className="w-full text-left"
                />
              }
            >
              <ItemMedia variant="icon">
                <Sparkles className="text-primary" aria-hidden="true" />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{tWelcome("optionFreshTitle")}</ItemTitle>
                <ItemDescription className="text-xs leading-relaxed">
                  {tWelcome("optionFreshDescription")}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <ArrowRight
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </ItemActions>
            </Item>
          </ItemGroup>

          <DialogFooter className="sm:justify-start">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <HardDrive
                className="mt-0.5 size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>{tWelcome("storageNote")}</span>
            </p>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <QuickSyncDialog
        open={quickSyncOpen}
        onOpenChange={setQuickSyncOpen}
        hideTrigger
      />

      <BackupSheet open={backupOpen} onOpenChange={setBackupOpen} hideTrigger />
    </>
  );
}
