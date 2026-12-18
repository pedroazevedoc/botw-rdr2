import { Code2, ExternalLink, Heart, MessageSquarePlus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getSupportUrl, SITE_LINKS } from "@/config/site";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export async function HomeContributeSection() {
  const t = await getTranslations("home.contribute");
  const supportUrl = getSupportUrl();

  return (
    <section>
      <Card className="border-primary/25 bg-card/90">
        <CardHeader className="gap-2">
          <Badge variant="outline" className="w-fit">
            {t("badge")}
          </Badge>
          <CardTitle className="text-xl">{t("title")}</CardTitle>
          <CardDescription className="max-w-3xl text-sm leading-relaxed">
            {t("description")}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={
                <a
                  href={SITE_LINKS.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              <Code2 data-icon="inline-start" aria-hidden="true" />
              <span>{t("githubCta")}</span>
              <ExternalLink data-icon="inline-end" aria-hidden="true" />
            </Button>

            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={
                <a
                  href={SITE_LINKS.feedbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              <MessageSquarePlus data-icon="inline-start" aria-hidden="true" />
              <span>{t("feedbackCta")}</span>
              <ExternalLink data-icon="inline-end" aria-hidden="true" />
            </Button>

            {supportUrl && (
              <Button
                variant="secondary"
                size="sm"
                nativeButton={false}
                render={
                  <a
                    href={supportUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <Heart data-icon="inline-start" aria-hidden="true" />
                <span>{t("supportCta")}</span>
                <ExternalLink data-icon="inline-end" aria-hidden="true" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
