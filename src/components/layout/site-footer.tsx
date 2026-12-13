import { Coffee, ExternalLink, MessageSquareWarning } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { COPYRIGHT_YEAR, getSupportUrl, SITE_LINKS } from "@/config/site";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { BrandMark } from "@/components/shared/brand-mark";

export async function SiteFooter() {
  const tBrand = await getTranslations("brand");
  const tFooter = await getTranslations("footer");
  const supportUrl = getSupportUrl();

  return (
    <footer className="border-t border-border/80 bg-card/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-xs text-muted-foreground sm:px-6">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-3">
            <BrandMark className="size-9" />
            <div className="flex flex-col gap-0.5 text-left">
              <span className="font-serif text-sm font-bold tracking-tight text-foreground">
                {tBrand("name")}
              </span>
              <span className="font-serif text-[11px] tracking-wide text-muted-foreground">
                {tBrand("edition")}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
            <Button
              variant="ghost"
              size="xs"
              nativeButton={false}
              render={
                <a
                  href={SITE_LINKS.authorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              <span>
                {tFooter("madeBy", { author: SITE_LINKS.authorName })}
              </span>
              <ExternalLink data-icon="inline-end" aria-hidden="true" />
            </Button>

            <Separator
              orientation="vertical"
              className="my-auto h-3.5 self-center"
            />

            <Button
              variant="ghost"
              size="xs"
              nativeButton={false}
              render={
                <a
                  href={SITE_LINKS.feedbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              <MessageSquareWarning
                data-icon="inline-start"
                aria-hidden="true"
              />
              <span>{tFooter("feedback")}</span>
            </Button>

            {supportUrl && (
              <>
                <Separator
                  orientation="vertical"
                  className="my-auto h-3.5 self-center"
                />

                <Button
                  variant="ghost"
                  size="xs"
                  nativeButton={false}
                  render={
                    <a
                      href={supportUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  }
                >
                  <Coffee data-icon="inline-start" aria-hidden="true" />
                  <span>{tFooter("support")}</span>
                </Button>
              </>
            )}
          </div>
        </div>

        <Separator />

        <div className="flex flex-col items-center justify-between gap-1.5 text-center sm:flex-row sm:text-left">
          <p className="text-foreground/80">
            {tFooter("copyright", { year: COPYRIGHT_YEAR })}
          </p>
          <p className="text-muted-foreground/90">{tFooter("disclaimer")}</p>
        </div>
      </div>
    </footer>
  );
}
