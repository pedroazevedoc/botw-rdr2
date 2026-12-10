import { BookOpen } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { VendorCatalog } from "@/components/catalog/vendor-catalog";

export default async function CatalogPage() {
  const tPage = await getTranslations("catalogPage");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={tPage("title")}
        description={tPage("description")}
        icon={BookOpen}
      />
      <VendorCatalog />
    </div>
  );
}
