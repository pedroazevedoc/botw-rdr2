import type { Locale, MaterialId } from "@/types/game";

const DEFAULT_SITE_URL = "https://botw-rdr2.vercel.app";

export const SITE_LINKS = {
  authorName: "Pedro Azevedo",
  authorUrl: "https://github.com/pedroazevedoc",
  repoUrl: "https://github.com/pedroazevedoc/botw-rdr2",
  feedbackUrl: "https://github.com/pedroazevedoc/botw-rdr2/issues/new",
} as const;

export const COPYRIGHT_YEAR = 2026;

export const PUBLIC_ROUTES = ["", "/catalog", "/hunting-list"] as const;

/**
 * Retorna a URL pública base do site sem barra final.
 */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configured) return DEFAULT_SITE_URL;
  return configured.replace(/\/+$/, "");
}

/**
 * Retorna a URL configurada para apoio voluntário (ex.: Buy Me a Coffee), se houver.
 */
export function getSupportUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_SUPPORT_URL?.trim();
  return configured ? configured : null;
}

/**
 * Retorna o token de verificação do Google Search Console, se configurado.
 */
export function getGoogleSiteVerification(): string | null {
  const configured = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
  return configured ? configured : null;
}

/**
 * Monta URL absoluta para uma rota localizada.
 */
export function buildLocalizedUrl(locale: Locale, pathname = ""): string {
  const normalizedPath = pathname
    ? pathname.startsWith("/")
      ? pathname
      : `/${pathname}`
    : "";
  return `${getSiteUrl()}/${locale}${normalizedPath}`;
}

/**
 * Monta o link do GitHub Issues pré-preenchido para reportar erro em um material.
 */
export function buildMaterialIssueUrl(
  materialId: MaterialId,
  materialName: string,
  locale: Locale
): string {
  const title =
    locale === "pt"
      ? `[Dados] Correção em ${materialName} (${materialId})`
      : `[Data] Fix for ${materialName} (${materialId})`;

  const body =
    locale === "pt"
      ? [
          `**Material:** ${materialName}`,
          `**ID:** \`${materialId}\``,
          `**Idioma da interface:** PT-BR`,
          "",
          "### O que precisa ser corrigido?",
          "(Descreva o erro encontrado: nome, animal, arma recomendada, região, quantidade ou receita.)",
        ].join("\n")
      : [
          `**Material:** ${materialName}`,
          `**ID:** \`${materialId}\``,
          `**Interface language:** EN`,
          "",
          "### What needs to be fixed?",
          "(Describe the issue: name, animal, recommended weapon, region, quantity, or recipe.)",
        ].join("\n");

  const params = new URLSearchParams({
    title,
    body,
    labels: "data-fix",
  });

  return `${SITE_LINKS.feedbackUrl}?${params.toString()}`;
}
