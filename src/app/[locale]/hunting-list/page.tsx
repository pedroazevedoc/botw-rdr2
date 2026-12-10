import { Crosshair } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function HuntingListPage() {
  const tPage = await getTranslations("huntingListPage");
  const tStatus = await getTranslations("status");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={tPage("title")}
        description={tPage("description")}
        icon={Crosshair}
      />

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
