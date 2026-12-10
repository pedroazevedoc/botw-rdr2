import { BookOpen } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function CatalogPage() {
  const tPage = await getTranslations("catalogPage");
  const tVendors = await getTranslations("vendors");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={tPage("title")}
        description={tPage("description")}
        icon={BookOpen}
      />

      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary">{tVendors("pearson.name")}</Badge>
        <Badge variant="outline">{tVendors("trapper.name")}</Badge>
        <Badge variant="outline">{tVendors("fence.name")}</Badge>
      </div>

      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="font-serif text-lg">
            {tPage("comingSoonTitle")}
          </CardTitle>
          <CardDescription>{tPage("comingSoonDescription")}</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
