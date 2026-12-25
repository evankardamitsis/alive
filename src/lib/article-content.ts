import { getImageProps } from "next/image"

/** Article text is at most 68 characters wide (see .article-content), about 700px. */
const ARTICLE_IMAGE_SIZES = "(max-width: 768px) 100vw, 700px"
/** Our own uploads. GIFs keep their animation and SVGs can't be resized, so both are served as they are. */
const RESIZABLE_IMAGE = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/.+(?<!\.gif|\.svg)$/i

/** src/srcset attributes that serve our uploads resized through next/image instead of as full originals. */
function imageSourceAttrs(escapedSrc: string): string {
  const src = escapedSrc.replace(/&amp;/g, "&")
  if (!RESIZABLE_IMAGE.test(src)) return `src="${escapedSrc}"`
  const { props } = getImageProps({ src, alt: "", fill: true, sizes: ARTICLE_IMAGE_SIZES })
  const attr = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;")
  return `srcset="${attr(props.srcSet ?? "")}" sizes="${ARTICLE_IMAGE_SIZES}" src="${attr(props.src)}"`
}

const FULL_WIDTH_IMAGE_STYLE =
  "display:block;width:100%;height:auto;margin:1.75rem 0;clear:both;float:none"

/** Resize inline images, and strip legacy float/width styles so text never wraps beside them. */
export function normalizeArticleImages(html: string): string {
  if (!html) return html

  return html.replace(/<img\b([^>]*)\/?>/gi, (_match, attrs: string) => {
    const src = attrs.match(/\bsrc="([^"]*)"/i)?.[1]
    if (!src) return _match

    const alt = attrs.match(/\balt="([^"]*)"/i)?.[1]
    const altAttr = alt !== undefined ? ` alt="${alt.replace(/"/g, "&quot;")}"` : ""

    return `<img ${imageSourceAttrs(src)}${altAttr} loading="lazy" decoding="async" style="${FULL_WIDTH_IMAGE_STYLE}">`
  })
}

/**
 * Mark paragraphs whose whole text is bold (e.g. interview questions written as
 * <p><strong><em>…</em></strong></p>) so they get the same look as real <h2> section titles.
 * Some interviews put questions and answers in one <p>, separated by <br>s; there each
 * all-bold line is lifted out into its own marked paragraph and the rest stays as it was.
 */
export function markBoldSubheads(html: string): string {
  if (!html) return html
  return html.replace(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi, (match, attrs: string, inner: string) => {
    if (/<(img|iframe|video|figure)\b/i.test(inner)) return match
    // Split on line breaks, keeping each run of <br>s so the untouched lines rejoin exactly.
    const parts = inner.split(/((?:\s*<br\s*\/?>\s*)+)/i)
    if (!parts.some((part, i) => i % 2 === 0 && isAllBold(part))) return match

    const out: string[] = []
    let plain = ""
    const flush = () => {
      if (stripTags(plain)) out.push(`<p${attrs}>${plain.replace(/^(?:\s*<br\s*\/?>\s*)+|(?:\s*<br\s*\/?>\s*)+$/gi, "")}</p>`)
      plain = ""
    }
    parts.forEach((part, i) => {
      if (i % 2 === 1) {
        plain += part
      } else if (isAllBold(part)) {
        flush()
        out.push(`<p${withClass(attrs, "article-subhead")}>${part.trim()}</p>`)
      } else {
        plain += part
      }
    })
    flush()
    return out.join("")
  })
}

/**
 * Mark the article's opening paragraph (the first plain top-level <p> with real text,
 * not a question/subhead and not inside a blockquote) so it can carry a drop cap.
 */
export function markLede(html: string): string {
  if (!html) return html
  const re = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    const [whole, attrs, inner] = m
    const before = html.slice(0, m.index)
    const quoteDepth = (before.match(/<blockquote\b/gi) ?? []).length - (before.match(/<\/blockquote>/gi) ?? []).length
    if (quoteDepth > 0 || /article-subhead/.test(attrs)) continue
    const text = stripTags(inner)
    if (text.length < 120) continue
    // Only letters make a good drop cap; skip paragraphs that open with a link, image or quote mark.
    if (!/^\p{L}/u.test(text) || /^\s*<(a|img)\b/i.test(inner)) return html
    return html.slice(0, m.index) + `<p${withClass(attrs, "article-lede")}>${inner}</p>` + html.slice(m.index + whole.length)
  }
  return html
}

function isAllBold(fragment: string): boolean {
  const text = stripTags(fragment)
  if (!text || text.length > 400) return false
  return !stripTags(fragment.replace(/<(strong|b)\b[^>]*>[\s\S]*?<\/\1>/gi, ""))
}

function withClass(attrs: string, cls: string): string {
  return /\bclass="/i.test(attrs) ? attrs.replace(/\bclass="/i, `class="${cls} `) : `${attrs} class="${cls}"`
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, "").replace(/&nbsp;|&#160;/g, " ").trim()
}

const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr",
])

/**
 * Split article HTML into chunks so promo banners can sit between them: after the `first`-th
 * paragraph, then every `every` paragraphs. A paragraph is a top-level <p>, or a block of text
 * ended by a double line break (<br><br>) inside a top-level <p> — some articles are written
 * that way; there the <p> is closed before the banner and reopened after it. A <p> inside a
 * blockquote or list never counts. No split is made unless at least `minAfter` paragraphs
 * follow, so a banner never lands at the very end. Unbalanced markup stays in one chunk.
 */
export function splitArticleForPromos(
  html: string,
  { first = 3, every = 6, minAfter = 2 }: { first?: number; every?: number; minAfter?: number } = {}
): string[] {
  if (!html) return [html]

  // Cut at `at`, continue from `resume` (they differ for a <br><br>, which is dropped at the cut).
  type Boundary = { at: number; resume: number; reopen: string | null }
  const tagRe = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*?(\/?)>/g
  const boundaries: Boundary[] = []
  let depth = 0
  let openP: string | null = null // opening tag of the current top-level <p>
  let lastBrEnd = -1 // end of a <br> directly inside the top-level <p>
  let lastBrStart = -1

  for (let m = tagRe.exec(html); m; m = tagRe.exec(html)) {
    const [tag, closing, rawName, selfClosing] = m
    if (!rawName) continue // comment
    const name = rawName.toLowerCase()
    const end = m.index + tag.length

    if (name === "br") {
      if (depth === 1 && openP) {
        const between = html.slice(lastBrEnd, m.index)
        if (lastBrEnd >= 0 && /^(\s|&nbsp;)*$/.test(between)) {
          boundaries.push({ at: lastBrStart, resume: end, reopen: openP })
          lastBrEnd = -1
        } else {
          lastBrEnd = end
          lastBrStart = m.index
        }
      }
      continue
    }
    if (VOID_TAGS.has(name) || selfClosing) continue
    lastBrEnd = -1

    if (closing) {
      depth -= 1
      if (depth < 0) return [html] // unbalanced: don't risk cutting it
      if (depth === 0 && name === "p") {
        // A double break right before </p> isn't a paragraph of its own.
        const last = boundaries[boundaries.length - 1]
        if (last?.reopen && !html.slice(last.resume, m.index).trim()) boundaries.pop()
        boundaries.push({ at: end, resume: end, reopen: null })
        openP = null
      }
    } else {
      if (depth === 0) openP = name === "p" ? tag : null
      depth += 1
    }
  }
  if (depth !== 0) return [html]

  const cuts: Boundary[] = []
  for (let n = first; n <= boundaries.length - minAfter; n += every) cuts.push(boundaries[n - 1])

  const chunks: string[] = []
  let start = 0
  let prefix = ""
  for (const cut of cuts) {
    chunks.push(prefix + html.slice(start, cut.at) + (cut.reopen ? "</p>" : ""))
    start = cut.resume
    prefix = cut.reopen ?? ""
  }
  chunks.push(prefix + html.slice(start))
  return chunks
}
