import { ArrowRight, BookOpen, Crosshair } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { MATERIALS, RECIPES, VENDORS } from "@/lib/game-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { HomeContributeSection } from "@/components/home/home-contribute-section";
import { HomeDashboard } from "@/components/home/home-dashboard";
import { HomeFeaturesSection } from "@/components/home/home-features-section";
import { WelcomeDialog } from "@/components/home/welcome-dialog";

export default async function HomePage() {
  const tHome = await getTranslations("home");

  return (
    <div className="flex flex-col gap-10">
      <Card className="border-primary/25 bg-card/90">
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{tHome("eyebrow")}</Badge>
            <Badge variant="secondary" className="tabular-nums">
              {tHome("statsBadge", {
                recipes: RECIPES.length,
                materials: MATERIALS.length,
                vendors: VENDORS.length,
              })}
            </Badge>
          </div>
          <h1 className="max-w-3xl text-2xl font-bold leading-tight text-foreground sm:text-4xl">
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

            <WelcomeDialog />
          </div>
        </CardContent>
      </Card>

      <HomeDashboard />

      <Separator />

      <HomeFeaturesSection />

      <HomeContributeSection />
    </div>
  );
}
