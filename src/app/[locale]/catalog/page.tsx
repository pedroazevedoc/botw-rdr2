import { BookOpen } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface CatalogPageProps {
  params: Promise<{ locale: string }>;
}

export default async function CatalogPage({ params }: CatalogPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const tPage = await getTranslations("catalogPage");
  const tVendors = await getTranslations("vendors");

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-primary">
          <BookOpen className="h-5 w-5" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            {tPage("title")}
          </h1>
        </div>
        <p className="text-sm text-muted-foreground sm:text-base">
          {tPage("description")}
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary">{tVendors("pearson.name")}</Badge>
        <Badge variant="outline">{tVendors("trapper.name")}</Badge>
        <Badge variant="outline">{tVendors("fence.name")}</Badge>
      </div>

      <Card className="border-dashed border-border bg-card/70">
        <CardHeader>
          <CardTitle className="font-serif text-lg">
            {tPage("comingSoonTitle")}
          </CardTitle>
          <CardDescription>{tPage("comingSoonDescription")}</CardDescription>
        </CardHeader>
        <CardContent />
      </Card>
    </div>
  );
}
