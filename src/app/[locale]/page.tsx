import { ArrowRight, BookOpen, Crosshair, Flame, Shield, Tent } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { VendorId } from "@/types/game";

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

const VENDOR_CARDS: Array<{
  id: VendorId;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "pearson", icon: Tent },
  { id: "trapper", icon: Flame },
  { id: "fence", icon: Shield },
];

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const tHome = await getTranslations("home");
  const tVendors = await getTranslations("vendors");

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-lg border border-border bg-card p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-primary/40 bg-primary/10 text-primary"
            >
              {tHome("eyebrow")}
            </Badge>
            <Badge variant="secondary">{tHome("phaseBadge")}</Badge>
          </div>

          <h1 className="max-w-3xl text-3xl font-bold leading-tight text-foreground sm:text-4xl">
            {tHome("headline")}
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {tHome("lead")}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/catalog"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>{tHome("ctaCatalog")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              href="/hunting-list"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Crosshair className="h-4 w-4" aria-hidden="true" />
              <span>{tHome("ctaHuntingList")}</span>
            </Link>
          </div>
        </div>
      </section>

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
            <Card key={id} className="border-border/90 bg-card">
              <CardHeader className="gap-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="font-serif text-xl">
                    {tVendors(`${id}.name`)}
                  </CardTitle>
                  <span className="flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-secondary text-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <CardDescription className="text-xs font-medium uppercase tracking-wider text-primary/90">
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
