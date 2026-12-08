import Link from "next/link"
import Image from "next/image"
import { formatDate, cleanExcerpt } from "@/lib/utils"
import type { PostWithRelations } from "@/types"

// Building blocks shared by the homepage, category pages and article pages:
// heavy rules over big condensed titles, cards, and dense thumbnail rows.

/** Page width and side padding for public pages. */
export const container = "mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8"
/** Space between page sections. */
export const sectionGap = "mt-12 md:mt-[72px]"

export function postHref(post: PostWithRelations) {
  return `/${post.category.slug}/${post.slug}`
}

export function Kicker({ post, onDark }: { post: PostWithRelations; onDark?: boolean }) {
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
export function SectionHeader({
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

/**
 * A cover photo at its own shape: the frame is exactly as tall as the photo, so the photo fills
 * it edge to edge and is never cropped. `className` sets the frame's width; `maxHeight` caps very
 * tall photos (the photo then narrows to keep its shape, still uncropped).
 */
export function Cover({
  post,
  className = "",
  sizes,
  priority,
  maxHeight,
}: {
  post: PostWithRelations
  className?: string
  sizes: string
  priority?: boolean
  maxHeight?: string
}) {
  if (!post.cover_image_url) {
    return <div className={`aspect-[3/2] ${className}`} style={{ backgroundColor: "var(--bg-2)" }} />
  }
  return (
    <div className={`overflow-hidden ${className}`}>
      <Image
        src={post.cover_image_url}
        alt={post.cover_image_alt ?? post.title}
        // Typical cover size: it only reserves space until the real photo's shape is known.
        width={1200}
        height={800}
        sizes={sizes}
        priority={priority}
        className={`mx-auto block h-auto transition-transform duration-500 group-hover:scale-[1.03] ${
          maxHeight ? `w-auto max-w-full ${maxHeight}` : "w-full"
        }`}
        style={{ backgroundColor: "var(--bg-2)" }}
      />
    </div>
  )
}

export function LeadStory({ post }: { post: PostWithRelations }) {
  const excerpt = cleanExcerpt(post.excerpt)
  return (
    <Link href={postHref(post)} className="group block min-w-0">
      <Cover post={post} sizes="(max-width: 1024px) 100vw, 760px" priority maxHeight="max-h-[80svh]" />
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

/** Same-size 16:9 frame; the whole image fits inside it (no cropping). */
export function FramedCover({ post, sizes, background = "var(--bg-2)" }: { post: PostWithRelations; sizes?: string; background?: string }) {
  return (
    <div className="relative aspect-video overflow-hidden" style={{ backgroundColor: background }}>
      {post.cover_image_url && (
        <Image
          src={post.cover_image_url}
          alt={post.cover_image_alt ?? post.title}
          fill
          sizes={sizes}
          className="object-contain transition-transform duration-500 group-hover:scale-[1.03]"
        />
      )}
    </div>
  )
}

export function Card({ post, framed = false }: { post: PostWithRelations; framed?: boolean }) {
  const excerpt = cleanExcerpt(post.excerpt)
  return (
    <Link href={postHref(post)} className="group block min-w-0">
      {framed ? (
        <FramedCover post={post} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px" />
      ) : (
        <Cover post={post} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px" />
      )}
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
export function ListRow({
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
  const size = thumb === "lg" ? "w-[104px]" : thumb === "square" ? "w-[72px]" : "w-[88px]"
  const excerpt = showExcerpt ? cleanExcerpt(post.excerpt) : ""
  return (
    <Link href={postHref(post)} className="group flex items-start gap-3.5 py-3.5" style={{ borderBottom: "1px solid var(--border)" }}>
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
