import { ImageResponse } from "next/og";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";

export const alt = "The Best of the West — RDR2 Hunting & Crafting Tracker";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;

  const tBrand = await getTranslations({ locale, namespace: "brand" });
  const tHome = await getTranslations({ locale, namespace: "home" });
  const tVendors = await getTranslations({ locale, namespace: "vendors" });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F4ECD8",
          color: "#241914",
          padding: "48px 56px",
          border: "14px solid #241914",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "2px solid #8B1E1E",
            paddingBottom: "18px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 22,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: "#8B1E1E",
              fontWeight: 700,
            }}
          >
            {tBrand("edition")}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 20,
              color: "#5C473B",
              fontWeight: 600,
            }}
          >
            {tHome("eyebrow")}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 72,
              fontWeight: 700,
              lineHeight: 1.05,
              color: "#241914",
            }}
          >
            {tBrand("name")}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 32,
              lineHeight: 1.35,
              color: "#4A362C",
              maxWidth: "960px",
            }}
          >
            {tHome("headline")}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #C8B89A",
            paddingTop: "22px",
          }}
        >
          <div style={{ display: "flex", gap: "16px" }}>
            {(["pearson", "trapper", "fence"] as const).map((vendor) => (
              <div
                key={vendor}
                style={{
                  display: "flex",
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "2px solid #8B1E1E",
                  backgroundColor: "#FAF5E8",
                  fontSize: 22,
                  fontWeight: 700,
                  color: "#8B1E1E",
                }}
              >
                {tVendors(`${vendor}.name`)}
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              fontSize: 22,
              fontWeight: 600,
              color: "#5C473B",
            }}
          >
            PT-BR · EN
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
