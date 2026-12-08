import type { CSSProperties } from "react"
import { Fragment } from "react"
import { notFound, permanentRedirect } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"
import { getPostBySlug, getRelatedPosts, getAdjacentPosts, getAllPublishedSlugs } from "@/lib/supabase/queries"
import { articleDescription, seoDescription, formatDate, estimateReadTime, wordCount } from "@/lib/utils"
import { markBoldSubheads, markLede, normalizeArticleImages, splitArticleForPromos } from "@/lib/article-content"
import { pageMetadata, SITE_NAME } from "@/lib/metadata"
import { getSiteUrl, siteUrl } from "@/lib/site"
import { Card, ListRow, SectionHeader, container, sectionGap } from "@/components/editorial/Blocks"
import type { PostWithRelations } from "@/types"
import { ReadingProgress } from "@/components/article/ReadingProgress"
import { ShareButtons } from "@/components/article/ShareButtons"
import { JsonLd } from "@/components/JsonLd"
import { getLivePromoBanners } from "@/lib/supabase/promo-banners"
import { PromoRails, PromoInFeed, PromoSidebar, inlineBannersFor } from "@/components/promo/PromoPlacements"
import { planArticlePage } from "@/lib/promo-plan"

export const revalidate = 60
export const dynamicParams = true

export async function generateStaticParams() {
  const slugs = await getAllPublishedSlugs()
  return slugs.map((p) => ({ category: p.category.slug, slug: p.slug }))
}

interface Props {
  params: Promise<{ category: string; slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug: rawSlug } = await params
  const slug = decodeURIComponent(rawSlug)
  const post = await getPostBySlug(slug)
  if (!post) return {}

  const description = seoDescription(post.excerpt, post.content) || undefined

  return pageMetadata({
    title: post.title,
    description,
    path: `/${post.category.slug}/${post.slug}`,
    type: "article",
    publishedTime: post.published_at ?? undefined,
    modifiedTime: post.updated_at ?? post.published_at ?? undefined,
    authors:
      post.author.show_on_site !== false
        ? [
            {
              name: post.author.name,
              url: siteUrl(`/author/${post.author.slug}`),
            },
          ]
        : [{ name: SITE_NAME, url: getSiteUrl() }],
    section: post.category.name,
    tags: post.tags.map((tag) => tag.name),
    og: {
      title: post.title,
      description,
      category: post.category.name,
      color: post.category.color ?? "#e63946",
      image: post.cover_image_url,
    },
  })
}

export default async function ArticlePage({ params }: Props) {
  const { slug: rawSlug, category } = await params
  const slug = decodeURIComponent(rawSlug)
  const post = await getPostBySlug(slug)
  if (!post) notFound()
  if (category !== post.category.slug || slug !== post.slug) {
    permanentRedirect(encodeURI(`/${post.category.slug}/${post.slug}`))
  }

  const [related, adjacent, liveBanners] = await Promise.all([
    getRelatedPosts(post, 7),
    getAdjacentPosts(post),
    getLivePromoBanners(),
  ])
  const promos = inlineBannersFor(liveBanners, { type: "article", categoryId: post.category.id })
  // Banners go between paragraphs (after the 3rd, then every 6th) when any banner may sit there;
  // otherwise the text stays one block.
  const contentChunks = promos.some((b) => (b.placements ?? ["article"]).includes("article"))
    ? splitArticleForPromos(markLede(markBoldSubheads(normalizeArticleImages(post.content))))
    : [markLede(markBoldSubheads(normalizeArticleImages(post.content)))]
  // In-article slots first, then sidebar, after-article and rails (see lib/promo-plan).
  const promoPlan = planArticlePage(promos, contentChunks.length - 1)
  // First three as read-also links after the text, the next four as cards at the bottom.
  const readAlso = related.slice(0, 3)
  const more = related.slice(3, 7)
  const readTime = estimateReadTime(post.content)
  const excerpt = articleDescription(post.excerpt, post.content, 260)
  const postUrl = siteUrl(`/${post.category.slug}/${post.slug}`)
  const organizationId = `${getSiteUrl()}/#organization`
  const authorUrl = siteUrl(`/author/${post.author.slug}`)
  const authorSameAs = Object.values(post.author.social_links ?? {}).filter(
    (url): url is string => typeof url === "string" && /^https?:\/\//.test(url)
  )

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle",
        "@id": `${postUrl}/#article`,
        headline: post.title,
        description: excerpt || undefined,
        url: postUrl,
        mainEntityOfPage: { "@type": "WebPage", "@id": postUrl },
        datePublished: post.published_at,
        dateModified: post.updated_at ?? post.published_at,
        image: post.cover_image_url ? [post.cover_image_url] : undefined,
        thumbnailUrl: post.cover_image_url ?? undefined,
        author:
          post.author.show_on_site !== false
            ? {
                "@type": "Person",
                "@id": `${authorUrl}/#person`,
                name: post.author.name,
                url: authorUrl,
                sameAs: authorSameAs.length > 0 ? authorSameAs : undefined,
              }
            : { "@id": organizationId },
        publisher: { "@id": organizationId },
        articleSection: post.category.name,
        keywords: post.tags.map((tag) => tag.name).join(", ") || undefined,
        wordCount: wordCount(post.content),
        timeRequired: `PT${readTime}M`,
        isAccessibleForFree: true,
        inLanguage: "el-GR",
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${postUrl}/#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Αρχική",
            item: getSiteUrl(),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: post.category.name,
            item: siteUrl(`/${post.category.slug}`),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: post.title,
            item: postUrl,
          },
        ],
      },
    ],
  }

  return (
    <PromoRails left={promoPlan.left} right={promoPlan.right}>
      <JsonLd data={jsonLd} />
      <ReadingProgress />

      {/* ── Headline ── */}
      <header className={`${container} pt-6 md:pt-10`}>
        <div className="pt-3" style={{ borderTop: `8px solid ${post.category.color ?? "#e63946"}` }}>
          <Link
            href={`/${post.category.slug}`}
            className="inline-block px-2 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-black"
            style={{ backgroundColor: post.category.color ?? "#e63946" }}
          >
            {post.category.name}
          </Link>
          <h1
            className="mt-4 max-w-5xl text-[40px] font-extrabold leading-[0.98] tracking-[-0.01em] md:text-[64px] lg:text-[76px]"
            style={{ fontFamily: "var(--font-condensed)" }}
          >
            {post.title}
          </h1>
          {excerpt && (
            <p className="mt-4 max-w-3xl text-xl leading-snug md:text-2xl" style={{ color: "var(--fg-2)" }}>
              {excerpt}
            </p>
          )}
        </div>

        <div
          className="mt-6 flex flex-wrap items-center justify-between gap-4 py-4"
          style={{ borderTop: "3px solid var(--fg)", borderBottom: "1px solid var(--border)" }}
        >
          <div className="flex items-center gap-3">
            {post.author.show_on_site !== false && post.author.avatar_url && (
              <Image
                src={post.author.avatar_url}
                alt=""
                width={40}
                height={40}
                className="h-10 w-10 shrink-0 rounded-full object-cover"
              />
            )}
            <div className="text-sm">
              {post.author.show_on_site !== false && (
                <Link href={`/author/${post.author.slug}`} className="font-bold underline-offset-2 hover:underline">
                  {post.author.name}
                </Link>
              )}
              <p className="text-xs" style={{ color: "var(--fg-3)" }}>
                {formatDate(post.published_at!)} · {readTime} λεπτά ανάγνωση
              </p>
            </div>
          </div>
          <ShareButtons title={post.title} url={postUrl} />
        </div>
      </header>

      {/* ── Cover: the whole photo at its own shape; very tall photos capped at 80% of the screen ── */}
      {post.cover_image_url && (
        <figure className={`${container} mt-6`}>
          <div style={{ backgroundColor: "var(--bg-2)" }}>
            <Image
              src={post.cover_image_url}
              alt={post.cover_image_alt ?? post.title}
              // Typical cover size; it only reserves space until the real photo loads.
              width={1280}
              height={720}
              sizes="(max-width: 1240px) 100vw, 1176px"
              className="mx-auto block h-auto max-h-[80svh] w-full object-contain"
              priority
            />
          </div>
        </figure>
      )}

      {/* ── Body + sidebar ── */}
      <div className={`${container} pt-8 md:pt-12`}>
        <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-16">
          <div className="min-w-0" style={{ "--cat": post.category.color ?? "#e63946" } as CSSProperties}>
            {/* Banners sit between blocks of text, never inside one (article-content styles every img). */}
            {contentChunks.map((html, i) => (
              <Fragment key={i}>
                {i > 0 && <PromoInFeed pick={promoPlan.inArticle[i - 1]} placement="article" className="my-10" />}
                <div className="article-content" dangerouslySetInnerHTML={{ __html: html }} />
              </Fragment>
            ))}

            {/* Read-also links: crawlable links to related articles, right after the text. */}
            {readAlso.length > 0 && (
              <section aria-labelledby="also-h" className="mt-12 max-w-[68ch]">
                <div className="pt-2.5" style={{ borderTop: `5px solid ${post.category.color ?? "var(--fg)"}` }}>
                  <h2
                    id="also-h"
                    className="text-[30px] font-extrabold uppercase leading-none"
                    style={{ fontFamily: "var(--font-condensed)" }}
                  >
                    Διάβασε επίσης
                  </h2>
                </div>
                {readAlso.map((p) => (
                  <ListRow key={p.id} post={p} />
                ))}
              </section>
            )}

            <PromoInFeed pick={promoPlan.afterArticle} className="mt-12" />

            {/* Tags */}
            {post.tags && post.tags.length > 0 && (
              <div className="mt-12 flex max-w-[68ch] flex-wrap gap-2">
                {post.tags.map((t) => (
                  <Link
                    key={t.id}
                    href={`/tag/${t.slug}`}
                    className="px-3 py-1.5 text-xs font-bold uppercase tracking-[0.06em] transition-colors hover:text-[#e63946]"
                    style={{ border: "2px solid var(--fg)" }}
                  >
                    #{t.name}
                  </Link>
                ))}
              </div>
            )}

            {/* Share footer */}
            <div className="mt-10 max-w-[68ch] pt-6" style={{ borderTop: "1px solid var(--border)" }}>
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--fg-3)" }}>
                Μοιράσου το
              </p>
              <ShareButtons title={post.title} url={postUrl} />
            </div>

            {/* Prev / Next */}
            {(adjacent.prev || adjacent.next) && (
              <nav
                aria-label="Άλλα άρθρα"
                className="mt-10 grid max-w-[68ch] grid-cols-1 gap-6 pt-5 sm:grid-cols-2"
                style={{ borderTop: "3px solid var(--fg)" }}
              >
                {adjacent.prev ? (
                  <AdjacentLink post={adjacent.prev} label="← Προηγούμενο" />
                ) : (
                  <div />
                )}
                {adjacent.next && <AdjacentLink post={adjacent.next} label="Επόμενο →" alignEnd />}
              </nav>
            )}
          </div>

          {/* Sidebar */}
          <aside className="hidden xl:block">
            <div className="sticky top-20 space-y-8">
              <PromoSidebar pick={promoPlan.sidebar} />
              {post.author.show_on_site !== false && (
                <Link href={`/author/${post.author.slug}`} className="group block pt-2.5" style={{ borderTop: "5px solid var(--fg)" }}>
                  <p
                    className="text-[24px] font-extrabold uppercase leading-none"
                    style={{ fontFamily: "var(--font-condensed)" }}
                  >
                    Συντάκτης
                  </p>
                  <div className="mt-4 flex items-center gap-3">
                    {post.author.avatar_url && (
                      <Image
                        src={post.author.avatar_url}
                        alt=""
                        width={48}
                        height={48}
                        className="h-12 w-12 shrink-0 rounded-full object-cover"
                      />
                    )}
                    <p className="font-bold underline-offset-2 group-hover:underline">{post.author.name}</p>
                  </div>
                  {post.author.bio && (
                    <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--fg-2)" }}>
                      {post.author.bio}
                    </p>
                  )}
                </Link>
              )}
            </div>
          </aside>
        </div>

        {/* More from the section */}
        {more.length > 0 && (
          <section aria-labelledby="more-h" className={sectionGap}>
            <SectionHeader
              id="more-h"
              title={`Περισσότερα: ${post.category.name}`}
              href={`/${post.category.slug}`}
              color={post.category.color}
            />
            <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {more.map((p) => (
                <Card key={p.id} post={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </PromoRails>
  )
}

function AdjacentLink({ post, label, alignEnd }: { post: PostWithRelations; label: string; alignEnd?: boolean }) {
  return (
    <Link href={`/${post.category.slug}/${post.slug}`} className={`group block ${alignEnd ? "sm:text-right" : ""}`}>
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--fg-3)" }}>
        {label}
      </p>
      <p
        className="line-clamp-3 text-[22px] font-extrabold leading-tight transition-colors group-hover:text-[#e63946]"
        style={{ fontFamily: "var(--font-condensed)" }}
      >
        {post.title}
      </p>
    </Link>
  )
}
