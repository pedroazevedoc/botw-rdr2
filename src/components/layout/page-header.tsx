import type { ComponentType } from "react";

interface PageHeaderProps {
  title: string;
  description: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

export function PageHeader({
  title,
  description,
  icon: Icon,
}: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-2">
      <div className="flex items-center gap-2 text-primary">
        <Icon className="size-5 shrink-0" aria-hidden={true} />
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          {title}
        </h1>
      </div>
      <p className="text-sm text-muted-foreground sm:text-base">
        {description}
      </p>
    </header>
  );
}
