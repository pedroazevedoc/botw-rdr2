"use client";

import { useId } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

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
  const labelId = useId();

  return (
    <div className="flex flex-col gap-2">
      <span
        id={labelId}
        className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
      >
        {label}
      </span>
      <ToggleGroup
        aria-labelledby={labelId}
        variant="outline"
        size="sm"
        spacing={1.5}
        className="w-full flex-wrap"
        value={[value]}
        onValueChange={(nextValues) => {
          const selected = nextValues[0];
          if (selected) {
            onChange(selected as T);
          }
        }}
      >
        {options.map((option) => (
          <ToggleGroupItem key={option.value} value={option.value}>
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
