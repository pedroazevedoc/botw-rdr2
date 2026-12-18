import {
  Crosshair,
  Database,
  Globe,
  Layers,
  ListChecks,
  Table2,
  type LucideIcon,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const FEATURE_ITEMS: ReadonlyArray<{
  key:
    | "reverseView"
    | "bilingualSearch"
    | "views"
    | "independentStock"
    | "quickSync"
    | "localPrivacy";
  icon: LucideIcon;
}> = [
  { key: "reverseView", icon: Crosshair },
  { key: "bilingualSearch", icon: Globe },
  { key: "views", icon: Table2 },
  { key: "independentStock", icon: Layers },
  { key: "quickSync", icon: ListChecks },
  { key: "localPrivacy", icon: Database },
];

export async function HomeFeaturesSection() {
  const t = await getTranslations("home.features");

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold text-foreground">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURE_ITEMS.map(({ key, icon: Icon }) => (
          <Card key={key}>
            <CardHeader className="gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-sm border border-border bg-secondary text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <CardTitle className="text-base">
                  {t(`${key}Title`)}
                </CardTitle>
              </div>
              <CardDescription className="text-sm leading-relaxed">
                {t(`${key}Description`)}
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </section>
  );
}
