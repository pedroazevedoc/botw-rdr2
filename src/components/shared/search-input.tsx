"use client";

import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoFocusOnDesktop?: boolean;
  enableShortcut?: boolean;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tagName = target.tagName;
  return (
    tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT" ||
    target.isContentEditable
  );
}

function hasOpenDialog(): boolean {
  return document.querySelector('[role="dialog"]') !== null;
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  autoFocusOnDesktop = true,
  enableShortcut = true,
}: SearchInputProps) {
  const tSearch = useTranslations("search");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!autoFocusOnDesktop) {
      return;
    }

    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (!isFinePointer || hasOpenDialog()) {
      return;
    }

    const active = document.activeElement;
    if (active && active !== document.body) {
      return;
    }

    inputRef.current?.focus({ preventScroll: true });
  }, [autoFocusOnDesktop]);

  useEffect(() => {
    if (!enableShortcut) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (hasOpenDialog()) {
        return;
      }

      const isModK =
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        event.key.toLowerCase() === "k";
      const isSlash =
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditableElement(event.target);

      if (!isModK && !isSlash) {
        return;
      }

      const input = inputRef.current;
      if (!input) {
        return;
      }

      event.preventDefault();
      input.focus();
      input.select();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enableShortcut]);

  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Escape") {
      return;
    }

    if (value.length > 0) {
      event.preventDefault();
      onChange("");
      return;
    }

    inputRef.current?.blur();
  }

  return (
    <InputGroup>
      <InputGroupAddon align="inline-start">
        <Search aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput
        ref={inputRef}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleInputKeyDown}
        placeholder={placeholder}
        aria-keyshortcuts={enableShortcut ? "/ Control+k Meta+k" : undefined}
        className="[&::-webkit-search-cancel-button]:appearance-none"
      />
      {value.length > 0 ? (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            onClick={() => onChange("")}
            aria-label={tSearch("clearAria")}
          >
            <X aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      ) : (
        enableShortcut && (
          <InputGroupAddon align="inline-end" className="hidden sm:flex">
            <Kbd aria-hidden="true">/</Kbd>
          </InputGroupAddon>
        )
      )}
    </InputGroup>
  );
}
