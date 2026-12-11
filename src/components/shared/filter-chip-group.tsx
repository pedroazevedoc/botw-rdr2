"use client";

import { Button } from "@/components/ui/button";

export interface FilterChipOption<T extends string> {
  value: T;
  label: string;
}

interface FilterChipGroupProps<T extends string> {
  label: string;
  value: T;
  options: readonly FilterChipOption<T>[];
  onChange: (value: T) => void;
}

export function FilterChipGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: FilterChipGroupProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-1.5"
    >
      <span className="mr-1 text-xs font-medium text-muted-foreground">
        {label}:
      </span>
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <Button
            key={option.value}
            type="button"
            variant={isActive ? "default" : "outline"}
            size="xs"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Button>
        );
      })}
    </div>
  );
}
