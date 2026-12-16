"use client";

import { Info, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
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
    <Card className="[--card-spacing:--spacing(3)] sm:[--card-spacing:--spacing(4)]">
      <CardHeader className="gap-1.5">
        <div className="flex min-w-0 items-start gap-1.5 sm:items-center sm:gap-2">
          <Icon
            className={cn(
              "mt-0.5 size-4 shrink-0 text-muted-foreground sm:mt-0 sm:size-5",
              toneClassName
            )}
            aria-hidden="true"
          />
          <CardDescription className="min-w-0 text-xs leading-snug sm:text-sm">
            {label}
          </CardDescription>
        </div>

        {description && (
          <CardAction>
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="text-muted-foreground hover:text-foreground"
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
          </CardAction>
        )}

        <CardTitle
          className={cn("text-2xl tabular-nums sm:text-3xl", toneClassName)}
        >
          {value}
        </CardTitle>
      </CardHeader>
    </Card>
  );
}
