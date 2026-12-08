import Image from "next/image"
import Link from "next/link"
import { formatDate, cleanExcerpt } from "@/lib/utils"
import type { Author, PostWithRelations } from "@/types"

interface ArticleCardProps {
  post: PostWithRelations
  variant?: "default" | "compact"
}

function AuthorCredit({
  author,
  className,
}: {
  author: Author
  className?: string
}) {
  if (author.show_on_site === false) return null
  return (
    <Link
      href={`/author/${author.slug}`}
      className={`hover:underline underline-offset-2 ${className ?? ""}`}
    >
      {author.name}
    </Link>
  )
}

export function ArticleCard({ post, variant = "default" }: ArticleCardProps) {
  const href = `/${post.category.slug}/${post.slug}`
  const excerpt = cleanExcerpt(post.excerpt)
  const showAuthor = post.author.show_on_site !== false

  if (variant === "compact") {
    return (
      <Link href={href} className="group flex gap-3 items-start">
        {post.cover_image_url && (
          <div className="w-16 shrink-0 overflow-hidden rounded-md">
            <Image
              src={post.cover_image_url}
              alt={post.cover_image_alt ?? post.title}
              width={128}
              height={96}
              sizes="64px"
              className="block h-auto w-full"
            />
          </div>
        )}
        <div className="min-w-0">
          <CategoryPill category={post.category} small />
          <h3
            className="mt-1 text-sm font-semibold leading-snug line-clamp-2 group-hover:opacity-60 transition-opacity"
            style={{ color: "var(--fg)" }}
          >
            {post.title}
          </h3>
        </div>
      </Link>
    )
  }

  return (
    <div className="group">
      <Link href={href} className="block">
        {post.cover_image_url && (
          <div className="mb-3 overflow-hidden rounded-xl">
            {/* The photo at its own shape: fills the frame, never cropped */}
            <Image
              src={post.cover_image_url}
              alt={post.cover_image_alt ?? post.title}
              width={1200}
              height={800}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="block h-auto w-full transition-transform duration-500 group-hover:scale-[1.03]"
              style={{ backgroundColor: "var(--bg-2)" }}
            />
          </div>
        )}
        <CategoryPill category={post.category} small />
        <h3
          className="mt-2 font-semibold leading-snug line-clamp-2 group-hover:opacity-60 transition-opacity"
          style={{ color: "var(--fg)", fontFamily: "var(--font-display)" }}
        >
          {post.title}
        </h3>
        {excerpt && (
          <p className="mt-1 text-sm line-clamp-2" style={{ color: "var(--fg-2)" }}>
            {excerpt}
          </p>
        )}
      </Link>
      <p className="mt-2 text-xs" style={{ color: "var(--fg-3)" }}>
        {showAuthor && (
          <>
            <AuthorCredit author={post.author} />
            {" · "}
          </>
        )}
        {formatDate(post.published_at!)}
      </p>
    </div>
  )
}

export function CategoryPill({
  category,
  small,
}: {
  category: PostWithRelations["category"]
  small?: boolean
}) {
  return (
    <span
      className={`inline-block rounded-full font-semibold uppercase tracking-wider text-black ${small ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-xs"}`}
      style={{ backgroundColor: category.color ?? "#e63946" }}
    >
      {category.name}
    </span>
  )
}
