import { Crosshair } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface HuntingListPageProps {
  params: Promise<{ locale: string }>;
}

export default async function HuntingListPage({
  params,
}: HuntingListPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const tPage = await getTranslations("huntingListPage");
  const tStatus = await getTranslations("status");

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-primary">
          <Crosshair className="h-5 w-5" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            {tPage("title")}
          </h1>
        </div>
        <p className="text-sm text-muted-foreground sm:text-base">
          {tPage("description")}
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        <Badge
          variant="outline"
          className="border-status-missing/40 bg-status-missing/10 text-status-missing"
        >
          {tStatus("missing")}
        </Badge>
        <Badge
          variant="outline"
          className="border-status-inventory/40 bg-status-inventory/10 text-status-inventory"
        >
          {tStatus("inInventory")}
        </Badge>
        <Badge
          variant="outline"
          className="border-status-delivered/40 bg-status-delivered/10 text-status-delivered"
        >
          {tStatus("delivered")}
        </Badge>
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
