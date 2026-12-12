import type { ComponentType } from "react";
import { ArrowRight, BookOpen, Crosshair, Flame, Shield, Tent } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { IntroBanner } from "@/components/home/intro-banner";
import type { VendorId } from "@/types/game";

const VENDOR_CARDS: ReadonlyArray<{
  id: VendorId;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}> = [
  { id: "pearson", icon: Tent },
  { id: "trapper", icon: Flame },
  { id: "fence", icon: Shield },
];

export default async function HomePage() {
  const tHome = await getTranslations("home");
  const tVendors = await getTranslations("vendors");

  return (
    <div className="flex flex-col gap-8">
      <IntroBanner />

      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{tHome("eyebrow")}</Badge>
            <Badge variant="secondary">{tHome("phaseBadge")}</Badge>
          </div>
          <h1 className="max-w-3xl text-3xl font-bold leading-tight text-foreground sm:text-4xl">
            {tHome("headline")}
          </h1>
          <CardDescription className="max-w-2xl text-base leading-relaxed sm:text-lg">
            {tHome("lead")}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/catalog" />}
            >
              <BookOpen data-icon="inline-start" aria-hidden="true" />
              <span>{tHome("ctaCatalog")}</span>
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Button>

            <Button
              variant="outline"
              size="lg"
              nativeButton={false}
              render={<Link href="/hunting-list" />}
            >
              <Crosshair data-icon="inline-start" aria-hidden="true" />
              <span>{tHome("ctaHuntingList")}</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Separator />

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-bold text-foreground">
            {tHome("quickOverviewTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {tHome("quickOverviewSubtitle")}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {VENDOR_CARDS.map(({ id, icon: Icon }) => (
            <Card key={id}>
              <CardHeader className="gap-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="font-serif text-xl">
                    {tVendors(`${id}.name`)}
                  </CardTitle>
                  <span className="flex size-8 items-center justify-center rounded-sm border border-border bg-secondary text-primary">
                    <Icon className="size-4" aria-hidden={true} />
                  </span>
                </div>
                <CardDescription className="text-xs font-medium uppercase tracking-wider text-primary">
                  {tVendors(`${id}.role`)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {tVendors(`${id}.description`)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <p className="rounded-md border border-dashed border-border bg-card/60 px-4 py-3 text-xs text-muted-foreground">
          {tHome("phaseNote")}
        </p>
      </section>
    </div>
  );
}
