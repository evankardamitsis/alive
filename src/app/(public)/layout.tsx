import type { Metadata } from "next"
import { Navbar } from "@/components/layout/Navbar"
import { Footer } from "@/components/layout/Footer"
import { JsonLd } from "@/components/JsonLd"
import { DEFAULT_DESCRIPTION, SITE_NAME } from "@/lib/metadata"
import { getSiteUrl, siteUrl } from "@/lib/site"
import { getAllCategories } from "@/lib/supabase/queries"
import { getLivePromoBanners } from "@/lib/supabase/promo-banners"
import { bannerFormats, isFullscreenFormat } from "@/lib/promo-banners"
import { PromoOverlays } from "@/components/promo/PromoOverlays"
import { PageviewTracker } from "@/components/analytics/PageviewTracker"
import { AdSenseScript } from "@/components/ads/AdSenseScript"

export const metadata: Metadata = {
  alternates: {
    types: { "application/rss+xml": siteUrl("/feed.xml") },
  },
}

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [banners, categoryList] = await Promise.all([
    getLivePromoBanners(),
    getAllCategories().catch(() => null),
  ])
  const categories = categoryList ?? []
  // Menu sections: only categories that exist (null if unknown: show every section).
  const sections = categoryList?.map((c) => c.slug) ?? null
  const takeovers = banners.filter((b) => bannerFormats(b).some(isFullscreenFormat))

  const baseUrl = getSiteUrl()
  const organizationId = `${baseUrl}/#organization`
  const websiteId = `${baseUrl}/#website`
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: SITE_NAME,
        alternateName: "Alive",
        url: baseUrl,
        logo: {
          "@type": "ImageObject",
          url: siteUrl("/logos/alive-on-light@3x.png"),
        },
        description: DEFAULT_DESCRIPTION,
        email: "hello@alivemag.gr",
        sameAs: ["https://www.instagram.com/alivemusicmag/"],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: baseUrl,
        name: SITE_NAME,
        description: DEFAULT_DESCRIPTION,
        inLanguage: "el-GR",
        publisher: { "@id": organizationId },
      },
    ],
  }

  return (
    <>
      <JsonLd data={jsonLd} />
      <Navbar sections={sections} />
      <main className="flex-1 pt-16">{children}</main>
      <Footer sections={sections} />
      <PageviewTracker />
      <AdSenseScript />
      {takeovers.length > 0 && (
        <PromoOverlays
          banners={takeovers}
          categories={categories.map(({ id, slug }) => ({ id, slug }))}
        />
      )}
    </>
  )
}
