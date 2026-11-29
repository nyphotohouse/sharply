import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { BotIdClient } from "botid/client";
import { Archivo, Crimson_Text } from "next/font/google";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { JsonLd } from "~/components/json-ld";
import { Toaster } from "~/components/ui/sonner";
import { isLocale, locales } from "~/i18n/config";
import { getMessagesForLocale } from "~/i18n/messages";
import { botIdProtectedRoutes } from "~/lib/security/botid-protected-routes";
import { buildDefaultOgImageUrl } from "~/lib/seo/default-og-image";
import {
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
} from "~/lib/seo/json-ld-helpers";
import { Providers } from "./providers";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const crimsonText = Crimson_Text({
  subsets: ["latin"],
  variable: "--font-fancy",
  display: "swap",
  weight: ["400"],
  style: ["normal", "italic"],
});

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: requestedLocale } = await params;
  if (!isLocale(requestedLocale)) {
    notFound();
  }

  const locale = requestedLocale;
  const t = await getTranslations({ locale, namespace: "metadata" });
  const defaultOgImageUrl = buildDefaultOgImageUrl(
    "https://www.sharplyphoto.com",
    locale,
  );

  return {
    metadataBase: new URL("https://www.sharplyphoto.com"),
    title: {
      default: "Sharply",
      template: "%s | Sharply",
    },
    description: t("siteDescription"),
    openGraph: {
      siteName: "Sharply",
      type: "website",
      title: {
        default: "Sharply",
        template: "%s | Sharply",
      },
      description: t("siteDescription"),
      images: [
        {
          url: defaultOgImageUrl,
          width: 1200,
          height: 630,
          alt: t("siteDescription"),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Sharply",
      description: t("siteDescription"),
      images: [defaultOgImageUrl],
    },
    robots: {
      index: true,
      follow: true,
    },
    icons: [{ rel: "icon", url: "/favicon.ico" }],
  };
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  const shouldMountAnalytics = process.env.VERCEL_ENV === "production";
  const shouldMountSpeedInsights =
    shouldMountAnalytics && process.env.ENABLE_VERCEL_SPEED_INSIGHTS === "true";

  if (!isLocale(locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessagesForLocale(locale);

  return (
    <html
      suppressHydrationWarning
      lang={locale}
      className={`${archivo.variable} ${crimsonText.variable}`}
    >
      <head>
        <BotIdClient protect={botIdProtectedRoutes} />
      </head>
      <body>
        <JsonLd data={[buildWebSiteJsonLd(), buildOrganizationJsonLd()]} />
        <Providers locale={locale} messages={messages} timeZone="UTC">
          {children}
          <Toaster />
        </Providers>
        {shouldMountAnalytics ? <Analytics /> : null}
        {shouldMountSpeedInsights ? <SpeedInsights /> : null}
      </body>
    </html>
  );
}
