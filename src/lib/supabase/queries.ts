import { unstable_cache } from "next/cache"
import { createPublicClient } from "./public"
import { POSTS_CACHE_TAG } from "@/lib/revalidate-posts"
import type { PostWithRelations, Category, Tag } from "@/types"

const POST_SELECT = `*, author:authors(*), category:categories(*), tags:post_tags(tag:tags(*))`

type PostTagRelation = Tag | { tag: Tag | null }
type PostRow = Omit<PostWithRelations, "tags"> & { tags?: PostTagRelation[] }

function withRelations(posts: PostRow[] | null): PostWithRelations[] {
  return (posts ?? [])
    .filter((post) => Boolean(post.category && post.author))
    .map((post) => ({
      ...post,
      tags: (post.tags ?? [])
        .map((relation) => ("tag" in relation ? relation.tag : relation))
        .filter((tag): tag is Tag => Boolean(tag)),
    }))
}

/**
 * Result of a query, or a throw when it failed. A failed lookup must never pass for "no such row":
 * that turns an outage into a cached 404, while a throw keeps the last good page being served.
 */
function rowOrThrow<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error
  return data
}

async function fetchCategoryId(slug: string): Promise<string | null> {
  const category = rowOrThrow(
    await createPublicClient().from("categories").select("id").eq("slug", slug).maybeSingle()
  )
  return category?.id ?? null
}

function liveNow() {
  return new Date().toISOString()
}

type LiveFilterableQuery<T> = {
  not(column: "published_at", operator: "is", value: null): T
  lte(column: "published_at", value: string): T
}

function applyLiveFilters<T extends LiveFilterableQuery<T>>(query: T): T {
  return query.not("published_at", "is", null).lte("published_at", liveNow())
}

async function fetchPublishedPosts(options?: {
  limit?: number
  offset?: number
  categorySlug?: string
  authorId?: string
  featured?: boolean
  excludeIds?: string[]
}) {
  const supabase = createPublicClient()
  const { limit = 12, offset = 0, categorySlug, authorId, featured, excludeIds } = options ?? {}

  const categoryId = categorySlug ? await fetchCategoryId(categorySlug) : null
  if (categorySlug && !categoryId) return []

  let query = applyLiveFilters(supabase.from("posts").select(POST_SELECT).eq("status", "published"))
    .order("published_at", { ascending: false })
    .range(offset, offset + limit - 1)

  if (categoryId) query = query.eq("category_id", categoryId)
  if (authorId) query = query.eq("author_id", authorId)
  if (featured !== undefined) query = query.eq("featured", featured)
  if (excludeIds && excludeIds.length > 0) query = query.not("id", "in", `(${excludeIds.join(",")})`)

  const { data, error } = await query
  if (error) throw error
  return withRelations(data as PostRow[])
}

export async function getPublishedPosts(options?: {
  limit?: number
  offset?: number
  categorySlug?: string
  authorId?: string
  featured?: boolean
  excludeIds?: string[]
}) {
  return unstable_cache(() => fetchPublishedPosts(options), ["getPublishedPosts", JSON.stringify(options ?? {})], {
    tags: [POSTS_CACHE_TAG],
    revalidate: 60,
  })()
}

export async function getCategorySpotlights(perCategory = 4) {
  return unstable_cache(
    async () => {
      const categories = await getAllCategories()
      const results = await Promise.all(
        categories.map(async (cat) => {
          const [featuredPost, recent] = await Promise.all([
            fetchCategoryFeaturedPost(cat.slug),
            fetchPublishedPosts({
              categorySlug: cat.slug,
              limit: perCategory + 1,
            }),
          ])
          let posts: PostWithRelations[]
          if (featuredPost) {
            const rest = recent.filter((p) => p.id !== featuredPost.id).slice(0, perCategory - 1)
            posts = [featuredPost, ...rest]
          } else {
            posts = recent.slice(0, perCategory)
          }
          return { category: cat, posts }
        })
      )
      return results.filter((r) => r.posts.length > 0)
    },
    ["getCategorySpotlights", String(perCategory)],
    { tags: [POSTS_CACHE_TAG], revalidate: 60 }
  )()
}

async function fetchPostBySlug(slug: string) {
  const supabase = createPublicClient()

  let data = rowOrThrow(
    await applyLiveFilters(
      supabase.from("posts").select(POST_SELECT).eq("slug", slug).eq("status", "published")
    ).maybeSingle()
  )

  if (!data && slug.length > 60) {
    const prefix = slug.slice(0, 60)
    data = rowOrThrow(
      await applyLiveFilters(
        supabase.from("posts").select(POST_SELECT).like("slug", `${prefix}%`).eq("status", "published")
      )
        .limit(1)
        .maybeSingle()
    )
  }

  if (!data) return null
  return withRelations([data as PostRow])[0] ?? null
}

/** Canonical path of a live post imported from WordPress, by its old post ID. */
export async function getPostPathByWpId(wpId: number): Promise<string | null> {
  return unstable_cache(
    async () => {
      const supabase = createPublicClient()
      const data = rowOrThrow(
        await applyLiveFilters(
          supabase.from("posts").select("slug, category:categories(slug)").eq("wp_id", wpId).eq("status", "published")
        )
          .limit(1)
          .maybeSingle()
      )
      const row = data as { slug: string; category: { slug: string } | { slug: string }[] | null } | null
      const category = Array.isArray(row?.category) ? row.category[0] : row?.category
      return row?.slug && category?.slug ? `/${category.slug}/${row.slug}` : null
    },
    ["getPostPathByWpId", String(wpId)],
    { tags: [POSTS_CACHE_TAG], revalidate: 300 }
  )()
}

/** Number of live posts, optionally in one category. */
export async function countPublishedPosts(options?: { categorySlug?: string }): Promise<number> {
  return unstable_cache(
    async () => {
      const supabase = createPublicClient()
      const categoryId = options?.categorySlug ? await fetchCategoryId(options.categorySlug) : null
      if (options?.categorySlug && !categoryId) return 0
      let query = applyLiveFilters(
        supabase.from("posts").select("id", { count: "exact", head: true }).eq("status", "published")
      )
      if (categoryId) query = query.eq("category_id", categoryId)
      const { count, error } = await query
      if (error) throw error
      return count ?? 0
    },
    ["countPublishedPosts", options?.categorySlug ?? ""],
    { tags: [POSTS_CACHE_TAG], revalidate: 60 }
  )()
}

export async function getPostBySlug(slug: string) {
  return unstable_cache(() => fetchPostBySlug(slug), ["getPostBySlug", slug], {
    tags: [POSTS_CACHE_TAG],
    revalidate: 60,
  })()
}

/** Cached so category pages (rendered per request) keep working while the database is unavailable. */
export async function getAllCategories(): Promise<Category[]> {
  return unstable_cache(
    async () => {
      const { data, error } = await createPublicClient().from("categories").select("*").order("name")
      if (error) throw error
      return data as Category[]
    },
    ["getAllCategories"],
    { tags: [POSTS_CACHE_TAG], revalidate: 60 }
  )()
}

export async function getFeaturedPosts(limit = 5) {
  return getPublishedPosts({ featured: true, limit })
}

async function fetchHeroPost(): Promise<PostWithRelations | null> {
  const supabase = createPublicClient()
  const data = rowOrThrow(
    await applyLiveFilters(
      supabase.from("posts").select(POST_SELECT).eq("status", "published").eq("is_hero", true)
    )
      .limit(1)
      .maybeSingle()
  )
  if (!data) return null
  return withRelations([data as PostRow])[0] ?? null
}

export async function getHeroPost(): Promise<PostWithRelations | null> {
  return unstable_cache(fetchHeroPost, ["getHeroPost"], {
    tags: [POSTS_CACHE_TAG],
    revalidate: 60,
  })()
}

async function fetchCategoryFeaturedPost(categorySlug: string): Promise<PostWithRelations | null> {
  const supabase = createPublicClient()
  const categoryId = await fetchCategoryId(categorySlug)
  if (!categoryId) return null

  const data = rowOrThrow(
    await applyLiveFilters(
      supabase
        .from("posts")
        .select(POST_SELECT)
        .eq("status", "published")
        .eq("category_id", categoryId)
        .eq("featured", true)
    )
      .limit(1)
      .maybeSingle()
  )
  if (!data) return null
  return withRelations([data as PostRow])[0] ?? null
}

export async function getCategoryFeaturedPost(categorySlug: string): Promise<PostWithRelations | null> {
  return unstable_cache(() => fetchCategoryFeaturedPost(categorySlug), ["getCategoryFeaturedPost", categorySlug], {
    tags: [POSTS_CACHE_TAG],
    revalidate: 60,
  })()
}

export async function getAdjacentPosts(post: PostWithRelations) {
  const supabase = createPublicClient()
  const date = post.published_at!

  const [prevResult, nextResult] = await Promise.all([
    applyLiveFilters(
      supabase
        .from("posts")
        .select(`id, title, slug, cover_image_url, cover_image_alt, category:categories(*)`)
        .eq("status", "published")
        .eq("category_id", post.category_id)
        .lt("published_at", date)
    )
      .order("published_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    applyLiveFilters(
      supabase
        .from("posts")
        .select(`id, title, slug, cover_image_url, cover_image_alt, category:categories(*)`)
        .eq("status", "published")
        .eq("category_id", post.category_id)
        .gt("published_at", date)
    )
      .order("published_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ])

  return {
    prev: rowOrThrow(prevResult) as (PostWithRelations & { category: PostWithRelations["category"] }) | null,
    next: rowOrThrow(nextResult) as (PostWithRelations & { category: PostWithRelations["category"] }) | null,
  }
}

export async function getTagBySlug(slug: string) {
  const supabase = createPublicClient()
  const data = rowOrThrow(await supabase.from("tags").select("*").eq("slug", slug).maybeSingle())
  return data as { id: string; name: string; slug: string } | null
}

async function fetchPostsByTag(tagSlug: string, limit = 24) {
  const supabase = createPublicClient()
  const tag = await getTagBySlug(tagSlug)
  if (!tag) return []
  // Filter on the join in the database: fetching the newest posts and filtering here
  // missed every tagged post older than the newest `limit`.
  const { data, error } = await applyLiveFilters(
    supabase
      .from("posts")
      .select(`${POST_SELECT}, tag_filter:post_tags!inner(tag_id)`)
      .eq("status", "published")
      .eq("tag_filter.tag_id", tag.id)
  )
    .order("published_at", { ascending: false })
    .limit(limit)
  if (error) throw error
  return withRelations(data as PostRow[])
}

/** Live posts per tag id. Tags missing from the map have none. */
export async function getTagPostCounts(): Promise<Record<string, number>> {
  return unstable_cache(
    async () => {
      const supabase = createPublicClient()
      const { data, error } = await supabase
        .from("post_tags")
        .select("tag_id, post:posts!inner(id)")
        .eq("post.status", "published")
        .not("post.published_at", "is", null)
        .lte("post.published_at", liveNow())
      if (error) throw error
      const counts: Record<string, number> = {}
      for (const row of data ?? []) counts[row.tag_id] = (counts[row.tag_id] ?? 0) + 1
      return counts
    },
    ["getTagPostCounts"],
    { tags: [POSTS_CACHE_TAG], revalidate: 300 }
  )()
}

export async function getPostsByTag(tagSlug: string, limit = 24) {
  return unstable_cache(() => fetchPostsByTag(tagSlug, limit), ["getPostsByTag", tagSlug, String(limit)], {
    tags: [POSTS_CACHE_TAG],
    revalidate: 60,
  })()
}

export async function getAllTags() {
  const supabase = createPublicClient()
  const { data, error } = await supabase.from("tags").select("*").order("name")
  if (error) throw error
  return data as { id: string; name: string; slug: string }[]
}

export async function getAuthorBySlug(slug: string) {
  return unstable_cache(
    async () => {
      const supabase = createPublicClient()
      const data = rowOrThrow(
        await supabase
          .from("authors")
          .select("id, name, slug, bio, avatar_url, social_links, show_on_site")
          .eq("slug", slug)
          .eq("show_on_site", true)
          .maybeSingle()
      )
      return data as {
        id: string
        name: string
        slug: string
        bio: string | null
        avatar_url: string | null
        social_links: Record<string, string>
        show_on_site: boolean
      } | null
    },
    ["getAuthorBySlug", slug],
    { tags: [POSTS_CACHE_TAG], revalidate: 60 }
  )()
}

export async function getPostsByAuthor(authorId: string, limit = 24) {
  return getPublishedPosts({ authorId, limit })
}

export async function getPublicAuthors() {
  return unstable_cache(
    async () => {
      const supabase = createPublicClient()
      const { data, error } = await supabase
        .from("authors")
        .select("id, name, slug")
        .eq("show_on_site", true)
        .order("name")
      if (error) throw error
      return (data ?? []) as { id: string; name: string; slug: string }[]
    },
    ["getPublicAuthors"],
    { tags: [POSTS_CACHE_TAG], revalidate: 60 }
  )()
}

type PublishedSlug = {
  slug: string
  published_at: string
  updated_at: string
  cover_image_url: string | null
  category: { slug: string }
}

async function fetchAllPublishedSlugs(): Promise<PublishedSlug[]> {
  const supabase = createPublicClient()
  const { data, error } = await applyLiveFilters(
    supabase
      .from("posts")
      .select("slug, published_at, updated_at, cover_image_url, category:categories(slug)")
      .eq("status", "published")
  ).order("published_at", { ascending: false })
  if (error) throw error

  return (data ?? [])
    .map(
      (row: {
        slug: string
        published_at: string
        updated_at: string
        cover_image_url: string | null
        category: { slug: string } | { slug: string }[] | null
      }) => {
        const category = Array.isArray(row.category) ? row.category[0] : row.category
        if (!category?.slug || !row.slug || !row.published_at || !row.updated_at) return null
        return {
          slug: row.slug,
          published_at: row.published_at,
          updated_at: row.updated_at,
          cover_image_url: row.cover_image_url,
          category: { slug: category.slug },
        }
      }
    )
    .filter((row: PublishedSlug | null): row is PublishedSlug => row !== null)
}

export async function getAllPublishedSlugs(): Promise<PublishedSlug[]> {
  return unstable_cache(fetchAllPublishedSlugs, ["getAllPublishedSlugs"], {
    tags: [POSTS_CACHE_TAG],
    revalidate: 60,
  })()
}

async function fetchSearchPosts(query: string, limit = 24) {
  if (!query.trim()) return []
  const supabase = createPublicClient()
  const term = `%${query.trim()}%`
  const { data, error } = await applyLiveFilters(
    supabase.from("posts").select(POST_SELECT).eq("status", "published").or(`title.ilike.${term},excerpt.ilike.${term}`)
  )
    .order("published_at", { ascending: false })
    .limit(limit)
  if (error) throw error
  return withRelations(data as PostRow[])
}

export async function searchPosts(query: string, limit = 24) {
  return unstable_cache(() => fetchSearchPosts(query, limit), ["searchPosts", query, String(limit)], {
    tags: [POSTS_CACHE_TAG],
    revalidate: 60,
  })()
}

export async function getRelatedPosts(post: PostWithRelations, limit = 4) {
  const supabase = createPublicClient()
  const { data, error } = await applyLiveFilters(
    supabase
      .from("posts")
      .select(`*, author:authors(*), category:categories(*)`)
      .eq("status", "published")
      .eq("category_id", post.category_id)
      .neq("id", post.id)
  )
    .order("published_at", { ascending: false })
    .limit(limit)
  if (error) throw error

  return withRelations(data as PostRow[])
}
