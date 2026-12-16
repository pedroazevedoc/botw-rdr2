"use client";

import { Info, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";

interface MetricCardProps {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  toneClassName?: string;
  description?: string;
  infoAriaLabel?: string;
}

export function MetricCard({
  label,
  value,
  icon: Icon,
  toneClassName,
  description,
  infoAriaLabel,
}: MetricCardProps) {
  return (
    <Card>
      <CardHeader className="gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Icon
              className={cn(
                "size-4 shrink-0 text-muted-foreground",
                toneClassName
              )}
              aria-hidden="true"
            />
            <CardDescription className="truncate">{label}</CardDescription>
          </div>

          {description && (
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                    aria-label={infoAriaLabel ?? label}
                  />
                }
              >
                <Info aria-hidden="true" />
              </PopoverTrigger>
              <PopoverContent align="end" className="w-64">
                <PopoverHeader>
                  <PopoverTitle>{label}</PopoverTitle>
                  <PopoverDescription className="text-xs leading-relaxed">
                    {description}
                  </PopoverDescription>
                </PopoverHeader>
              </PopoverContent>
            </Popover>
          )}
        </div>
        <CardTitle
          className={cn("text-2xl tabular-nums sm:text-3xl", toneClassName)}
        >
          {value}
        </CardTitle>
      </CardHeader>
    </Card>
  );
}
