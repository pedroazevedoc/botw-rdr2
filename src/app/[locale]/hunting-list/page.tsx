import { Crosshair } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { HuntingListBoard } from "@/components/hunting-list/hunting-list-board";

export default async function HuntingListPage() {
  const tPage = await getTranslations("huntingListPage");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={tPage("title")}
        description={tPage("description")}
        icon={Crosshair}
      />
      <HuntingListBoard />
    </div>
  );
}
