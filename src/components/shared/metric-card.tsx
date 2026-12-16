import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface MetricCardProps {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  toneClassName?: string;
}

export function MetricCard({
  label,
  value,
  icon: Icon,
  toneClassName,
}: MetricCardProps) {
  return (
    <Card>
      <CardHeader className="gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <CardDescription className="truncate">{label}</CardDescription>
          <Icon
            className={cn("size-4 shrink-0 text-muted-foreground", toneClassName)}
            aria-hidden="true"
          />
        </div>
        <CardTitle className={cn("text-2xl tabular-nums sm:text-3xl", toneClassName)}>
          {value}
        </CardTitle>
      </CardHeader>
    </Card>
  );
}
