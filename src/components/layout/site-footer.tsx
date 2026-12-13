import { ExternalLink, MessageSquareWarning } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { SITE_LINKS } from "@/config/site";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export async function SiteFooter() {
  const tBrand = await getTranslations("brand");
  const tFooter = await getTranslations("footer");

  return (
    <footer className="border-t border-border/80 bg-card/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-muted-foreground sm:px-6">
        <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
          <span className="font-serif tracking-wide text-foreground/85">
            {tBrand("edition")}
          </span>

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

            <Separator orientation="vertical" className="h-3.5" />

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
          </div>
        </div>

        <p className="text-center text-muted-foreground/90 sm:text-left">
          {tFooter("disclaimer")}
        </p>
      </div>
    </footer>
  );
}
