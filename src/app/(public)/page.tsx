import Link from "next/link"
import type { Metadata } from "next"
import { getHeroPost, getPublishedPosts, getCategorySpotlights } from "@/lib/supabase/queries"
import { formatDate, cleanExcerpt } from "@/lib/utils"
import { CoverImage } from "@/components/article/CoverImage"
import {
  DEFAULT_DESCRIPTION,
  pageMetadata,
  SITE_NAME,
  SITE_TAGLINE,
} from "@/lib/metadata"
import type { Category, PostWithRelations } from "@/types"
import { getLivePromoBanners } from "@/lib/supabase/promo-banners"
import { PromoRails, PromoRow, inlineBannersFor } from "@/components/promo/PromoPlacements"
import { planListingPage } from "@/lib/promo-plan"

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const hero = (await getHeroPost()) ?? (await getPublishedPosts({ limit: 1 }))[0] ?? null

  if (hero) {
    const description = cleanExcerpt(hero.excerpt) || DEFAULT_DESCRIPTION
    return pageMetadata({
      description,
      path: "/",
      og: {
        title: hero.title,
        description,
        category: hero.category.name,
        color: hero.category.color,
        image: hero.cover_image_url,
      },
    })
  }

  return pageMetadata({
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: DEFAULT_DESCRIPTION,
    path: "/",
    og: { title: `${SITE_NAME} — ${SITE_TAGLINE}`, color: "#e63946" },
  })
}

// Sections with their own layout; every other category gets the standard card section.
const SPECIAL = ["interviews", "alivewith", "liveshows", "opinions", "reviews"]

const container = "mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8"
const sectionGap = "mt-12 md:mt-[72px]"

export default async function HomePage() {
  const [heroPost, recent, liveBanners] = await Promise.all([
    getHeroPost(),
    getPublishedPosts({ limit: 5 }),
    getLivePromoBanners(),
  ])
  const promos = planListingPage(inlineBannersFor(liveBanners, { type: "home" }))

  const hero = heroPost ?? recent[0] ?? null
  const nowPosts = recent.filter((p) => p.id !== hero?.id).slice(0, 4)
  const excludeIds = [hero?.id, ...nowPosts.map((p) => p.id)].filter(Boolean) as string[]

  const [latest, spotlights] = await Promise.all([
    getPublishedPosts({ limit: 10, excludeIds }),
    getCategorySpotlights(5),
  ])
  const bySlug = new Map(spotlights.map((s) => [s.category.slug, s]))
  const interviews = bySlug.get("interviews")
  const aliveWith = bySlug.get("alivewith")
  const liveshows = bySlug.get("liveshows")
  const opinions = bySlug.get("opinions")
  const reviews = bySlug.get("reviews")
  const others = spotlights.filter((s) => !SPECIAL.includes(s.category.slug))
  // The lead story is often an interview: don't show it twice at the top of the page.
  const interviewPosts = interviews?.posts.filter((p) => p.id !== hero?.id) ?? []

  return (
    <PromoRails left={promos.left} right={promos.right}>
      <h1 className="sr-only">Alive Magazine — μουσική, συνεντεύξεις, κριτικές, live και πολιτισμός</h1>

      {/* ── Lead story + "Τώρα" ── */}
      <div className={`${container} pt-5 md:pt-8`}>
        <section className="grid gap-5 md:gap-8 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
          {hero && <LeadStory post={hero} />}
          {nowPosts.length > 0 && (
            <aside aria-labelledby="now-h" className="min-w-0">
              <div className="flex items-baseline justify-between pt-2.5" style={{ borderTop: "5px solid var(--fg)" }}>
                <h2 id="now-h" className="text-[30px] font-extrabold uppercase leading-none" style={{ fontFamily: "var(--font-condensed)" }}>
                  Τώρα
                </h2>
              </div>
              {nowPosts.map((post) => (
                <ListRow key={post.id} post={post} thumb="lg" />
              ))}
            </aside>
          )}
        </section>

        {/* ── Latest ── */}
        {latest.length > 0 && (
          <section aria-labelledby="latest-h" className={sectionGap}>
            <SectionHeader id="latest-h" title="Τελευταία" />
            <div className="grid grid-cols-1 gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
              {latest.slice(0, 4).map((post) => (
                <Card key={post.id} post={post} />
              ))}
            </div>
            {latest.length > 4 && (
              <div
                className="mt-7 grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-x-6"
                style={{ borderTop: "3px solid var(--fg)" }}
              >
                {latest.slice(4).map((post) => (
                  <ListRow key={post.id} post={post} />
                ))}
              </div>
            )}
          </section>
        )}

        <PromoRow row={promos.feed[0]} className={sectionGap} />
      </div>

      {/* ── Interviews: dark band ── */}
      {interviews && interviewPosts.length > 0 && (
        <InterviewsBand category={interviews.category} posts={interviewPosts} />
      )}

      <div className={container}>
        {/* ── (A) Live With: swipe row ── */}
        {aliveWith && (
          <section aria-labelledby="alw-h" className={sectionGap}>
            <SectionHeader id="alw-h" title={aliveWith.category.name} href={`/${aliveWith.category.slug}`} />
            {aliveWith.category.description && (
              <p className="-mt-2 mb-5 text-[15px]" style={{ color: "var(--fg-2)" }}>
                {aliveWith.category.description}
              </p>
            )}
            <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 sm:scroll-px-0 overflow-x-auto px-4 pb-2 [scrollbar-width:thin] sm:mx-0 sm:px-0">
              {aliveWith.posts.map((post) => (
                <PortraitCard key={post.id} post={post} />
              ))}
            </div>
          </section>
        )}

        <PromoRow row={promos.feed[1]} className={sectionGap} />

        {/* ── Liveshows ── */}
        {liveshows && (
          <section aria-labelledby="live-h" className={sectionGap}>
            <SectionHeader
              id="live-h"
              title={<>Live<span style={{ color: "#e63946" }}>!</span></>}
              href={`/${liveshows.category.slug}`}
              linkLabel="Όλα τα live →"
            />
            <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-x-6">
              {liveshows.posts.map((post) => (
                <ListRow key={post.id} post={post} showExcerpt />
              ))}
            </div>
          </section>
        )}

        {/* ── Opinions + Reviews ── */}
        {(opinions || reviews) && (
          <div className={`${sectionGap} flex flex-wrap gap-x-10 gap-y-12`}>
            {opinions && (
              <section aria-labelledby="op-h" className="min-w-0 flex-[1_1_420px]">
                <SectionHeader id="op-h" title={opinions.category.name} href={`/${opinions.category.slug}`} color={opinions.category.color} />
                {opinions.posts.map((post, i) => (
                  <NumberedRow key={post.id} post={post} n={i + 1} />
                ))}
              </section>
            )}
            {reviews && (
              <section aria-labelledby="rev-h" className="min-w-0 flex-[1_1_420px]">
                <SectionHeader id="rev-h" title={reviews.category.name} href={`/${reviews.category.slug}`} color={reviews.category.color} />
                {reviews.posts.map((post) => (
                  <ListRow key={post.id} post={post} thumb="square" showAuthor />
                ))}
              </section>
            )}
          </div>
        )}

        <PromoRow row={promos.feed[2]} className={sectionGap} />

        {/* ── Every other category ── */}
        {others.map(({ category, posts }, i) => (
          <div key={category.id}>
            <section aria-labelledby={`cat-${category.slug}`} className={sectionGap}>
              <SectionHeader
                id={`cat-${category.slug}`}
                title={category.name}
                href={`/${category.slug}`}
                color={category.color}
              />
              <div className="grid grid-cols-1 gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
                {posts.slice(0, 4).map((post) => (
                  <Card key={post.id} post={post} />
                ))}
              </div>
            </section>
            {i % 2 === 1 && i < others.length - 1 && <PromoRow row={promos.feed[3 + Math.floor(i / 2)]} className={sectionGap} />}
          </div>
        ))}
      </div>
    </PromoRails>
  )
}

/* ───────────────────────── Pieces ───────────────────────── */

function postHref(post: PostWithRelations) {
  return `/${post.category.slug}/${post.slug}`
}

function Kicker({ post, onDark }: { post: PostWithRelations; onDark?: boolean }) {
  return (
    <div
      className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em]"
      style={{ color: onDark ? "var(--band-fg-2)" : "var(--fg-2)" }}
    >
      <span className="h-[7px] w-[7px] shrink-0 rounded-full" style={{ backgroundColor: post.category.color ?? "#e63946" }} />
      <span className="truncate">
        {post.category.name} · {formatDate(post.published_at!)}
      </span>
    </div>
  )
}

/** A heavy rule, a big condensed title and an optional "see all" link. */
function SectionHeader({
  id,
  title,
  href,
  color,
  linkLabel = "Όλα →",
  onDark,
}: {
  id: string
  title: React.ReactNode
  href?: string
  color?: string | null
  linkLabel?: string
  onDark?: boolean
}) {
  return (
    <div
      className="mb-5 flex items-baseline justify-between gap-3 pt-2.5"
      style={{ borderTop: `6px solid ${color ?? (onDark ? "var(--band-fg)" : "var(--fg)")}` }}
    >
      <h2
        id={id}
        className="text-[40px] font-extrabold uppercase leading-none md:text-[60px]"
        style={{ fontFamily: "var(--font-condensed)" }}
      >
        {title}
      </h2>
      {href && (
        <Link href={href} className="shrink-0 text-[13px] font-bold uppercase tracking-[0.06em] hover:text-[#e63946]">
          {linkLabel}
        </Link>
      )}
    </div>
  )
}

/** A cover photo frame: the whole photo, never cropped (see CoverImage). */
function Cover({
  post,
  className,
  sizes,
  priority,
}: {
  post: PostWithRelations
  className: string
  sizes: string
  priority?: boolean
}) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ backgroundColor: "var(--bg-2)" }}>
      {post.cover_image_url && (
        <CoverImage
          src={post.cover_image_url}
          alt={post.cover_image_alt ?? post.title}
          sizes={sizes}
          priority={priority}
          className="transition-transform duration-500 group-hover:scale-[1.03]"
        />
      )}
    </div>
  )
}

function LeadStory({ post }: { post: PostWithRelations }) {
  const excerpt = cleanExcerpt(post.excerpt)
  return (
    <Link href={postHref(post)} className="group block min-w-0">
      <Cover post={post} className="aspect-[3/2]" sizes="(max-width: 1024px) 100vw, 760px" priority />
      <div className="pt-3.5" style={{ borderTop: "5px solid #e63946" }}>
        <span
          className="inline-block px-2 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-black"
          style={{ backgroundColor: post.category.color ?? "#e63946" }}
        >
          {post.category.name}
        </span>
        <h2
          className="mt-3 text-[40px] font-extrabold uppercase leading-[0.95] tracking-[-0.01em] transition-colors group-hover:text-[#e63946] md:text-[64px] lg:text-[72px]"
          style={{ fontFamily: "var(--font-condensed)" }}
        >
          {post.title}
        </h2>
        {excerpt && (
          <p className="mt-3 max-w-[60ch] text-[17px] leading-normal" style={{ color: "var(--fg-2)" }}>
            {excerpt}
          </p>
        )}
        <p className="mt-2.5 text-[13px]" style={{ color: "var(--fg-3)" }}>
          {post.author.show_on_site !== false && <>{post.author.name} · </>}
          {formatDate(post.published_at!)}
        </p>
      </div>
    </Link>
  )
}

function Card({ post }: { post: PostWithRelations }) {
  const excerpt = cleanExcerpt(post.excerpt)
  return (
    <Link href={postHref(post)} className="group block min-w-0">
      <Cover post={post} className="aspect-[16/10]" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px" />
      <div className="mt-3">
        <Kicker post={post} />
      </div>
      <h3 className="mt-1.5 text-[19px] font-bold leading-tight tracking-[-0.01em] transition-colors group-hover:text-[#e63946]">
        {post.title}
      </h3>
      {excerpt && (
        <p className="mt-1.5 line-clamp-2 text-sm leading-normal" style={{ color: "var(--fg-2)" }}>
          {excerpt}
        </p>
      )}
    </Link>
  )
}

/** Thumbnail + headline row, the dense list format. */
function ListRow({
  post,
  thumb = "sm",
  showExcerpt,
  showAuthor,
}: {
  post: PostWithRelations
  thumb?: "sm" | "lg" | "square"
  showExcerpt?: boolean
  showAuthor?: boolean
}) {
  const size = thumb === "lg" ? "w-[104px] h-[78px]" : thumb === "square" ? "w-[72px] h-[72px]" : "w-[88px] h-[66px]"
  const excerpt = showExcerpt ? cleanExcerpt(post.excerpt) : ""
  return (
    <Link href={postHref(post)} className="group flex gap-3.5 py-3.5" style={{ borderBottom: "1px solid var(--border)" }}>
      <Cover post={post} className={`${size} shrink-0`} sizes="120px" />
      <div className="min-w-0">
        {showAuthor ? (
          <p className="text-xs" style={{ color: "var(--fg-3)" }}>
            {post.author.show_on_site !== false && <>{post.author.name} · </>}
            {formatDate(post.published_at!)}
          </p>
        ) : (
          <Kicker post={post} />
        )}
        <h3 className="mt-1 line-clamp-3 text-base font-bold leading-snug transition-colors group-hover:text-[#e63946]">
          {post.title}
        </h3>
        {excerpt && (
          <p className="mt-1 line-clamp-2 text-sm" style={{ color: "var(--fg-2)" }}>
            {excerpt}
          </p>
        )}
      </div>
    </Link>
  )
}

function NumberedRow({ post, n }: { post: PostWithRelations; n: number }) {
  return (
    <Link href={postHref(post)} className="group flex gap-4 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
      <span
        aria-hidden
        className="w-8 shrink-0 text-[40px] font-extrabold leading-[0.9]"
        style={{ fontFamily: "var(--font-condensed)", color: post.category.color ?? "var(--fg-3)" }}
      >
        {String(n).padStart(2, "0")}
      </span>
      <div className="min-w-0">
        <h3 className="text-lg font-bold leading-snug transition-colors group-hover:text-[#e63946]">{post.title}</h3>
        <p className="mt-1 text-[13px]" style={{ color: "var(--fg-3)" }}>
          {formatDate(post.published_at!)}
        </p>
      </div>
    </Link>
  )
}

function PortraitCard({ post }: { post: PostWithRelations }) {
  return (
    <Link href={postHref(post)} className="group block w-[72%] shrink-0 snap-start sm:w-[232px]">
      <div className="relative">
        <Cover post={post} className="aspect-[3/4]" sizes="(max-width: 640px) 72vw, 232px" />
        <span
          className="absolute bottom-3.5 left-3.5 px-2 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-black"
          style={{ backgroundColor: post.category.color ?? "#06d6a0" }}
        >
          {post.category.name}
        </span>
      </div>
      <h3
        className="mt-2.5 text-2xl font-extrabold uppercase leading-[1.05] transition-colors group-hover:text-[#e63946]"
        style={{ fontFamily: "var(--font-condensed)" }}
      >
        {post.title}
      </h3>
      <p className="mt-1 text-[13px]" style={{ color: "var(--fg-3)" }}>
        {formatDate(post.published_at!)}
      </p>
    </Link>
  )
}

function InterviewsBand({ category, posts }: { category: Category; posts: PostWithRelations[] }) {
  const [feature, ...rest] = posts
  const featureExcerpt = cleanExcerpt(feature.excerpt)
  return (
    <section
      aria-labelledby="int-h"
      className={`${sectionGap} py-12 md:py-[72px]`}
      style={{ backgroundColor: "var(--band)", color: "var(--band-fg)" }}
    >
      <div className={container}>
        <SectionHeader id="int-h" title={category.name} href={`/${category.slug}`} color={category.color} onDark />
        <div className="flex flex-wrap gap-8">
          <Link href={postHref(feature)} className="group block min-w-0 flex-[1_1_420px]">
            <Cover post={feature} className="aspect-[4/3]" sizes="(max-width: 1024px) 100vw, 600px" />
            <h3
              className="mt-4 text-[34px] font-extrabold uppercase leading-none transition-colors group-hover:text-[#ff6b75] md:text-[52px]"
              style={{ fontFamily: "var(--font-condensed)" }}
            >
              {feature.title}
            </h3>
            {featureExcerpt && (
              <p className="mt-2.5 text-[17px] leading-normal" style={{ color: "var(--band-fg-2)" }}>
                {featureExcerpt}
              </p>
            )}
            <p className="mt-2.5 text-[13px]" style={{ color: "var(--band-fg-2)" }}>
              {feature.author.show_on_site !== false && <>{feature.author.name} · </>}
              {formatDate(feature.published_at!)}
            </p>
          </Link>
          {rest.length > 0 && (
            <div className="grid min-w-0 flex-[1_1_360px] grid-cols-2 content-start gap-x-[18px] gap-y-6">
              {rest.slice(0, 4).map((post) => (
                <Link key={post.id} href={postHref(post)} className="group block min-w-0">
                  <Cover post={post} className="aspect-square" sizes="(max-width: 640px) 50vw, 280px" />
                  <h3 className="mt-2.5 line-clamp-3 text-[17px] font-extrabold leading-tight transition-colors group-hover:text-[#ff6b75]">
                    {post.title}
                  </h3>
                  <p className="mt-1 text-[13px]" style={{ color: "var(--band-fg-2)" }}>
                    {formatDate(post.published_at!)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
