import { getTranslations } from "next-intl/server";

export async function SiteFooter() {
  const tBrand = await getTranslations("brand");
  const tFooter = await getTranslations("footer");

  return (
    <footer className="border-t border-border/80 bg-card/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-center text-xs text-muted-foreground sm:flex-row sm:px-6 sm:text-left">
        <span className="font-serif tracking-wide text-foreground/80">
          {tBrand("edition")}
        </span>
        <span>{tFooter("disclaimer")}</span>
      </div>
    </footer>
  );
}
