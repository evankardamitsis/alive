import Link from "next/link"

const SECTIONS = [
  { label: "Culture", slug: "culture" },
  { label: "Opinions", slug: "opinions" },
  { label: "Liveshows", slug: "liveshows" },
  { label: "(A) Live With", slug: "alivewith" },
  { label: "Reviews", slug: "reviews" },
  { label: "Spotlight", slug: "spotlight" },
  { label: "Interviews", slug: "interviews" },
]

/** `sections`: slugs of the categories that exist (see Navbar). */
export function Footer({ sections }: { sections: string[] | null }) {
  const links = SECTIONS.filter((s) => !sections || sections.includes(s.slug))
  return (
    <footer className="mt-16 md:mt-24" style={{ backgroundColor: "var(--band)", color: "var(--band-fg)" }}>
      <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-10 px-4 pt-12 pb-8 sm:px-6 lg:px-8">
        <div className="min-w-0 flex-[1_1_280px]">
          <div
            className="text-[64px] font-black leading-[0.9] tracking-[-0.05em]"
            style={{ fontFamily: "var(--font-urbanist)" }}
          >
            alive<span style={{ color: "#e63946" }}>.</span>
          </div>
          <p className="mt-3 max-w-sm text-[15px] leading-relaxed" style={{ color: "var(--band-fg-2)" }}>
            Keep the curiosity ALIVE. Το πρώτο community-first μουσικό blog στην Ελλάδα.
          </p>
        </div>

        <nav aria-label="Ενότητες" className="grid min-w-0 flex-[1_1_280px] grid-cols-2 content-start gap-x-6 gap-y-2.5">
          {links.map((s) => (
            <Link
              key={s.slug}
              href={`/${s.slug}`}
              className="text-[19px] font-semibold uppercase transition-colors hover:text-[#ff6b75]"
              style={{ fontFamily: "var(--font-condensed)" }}
            >
              {s.label}
            </Link>
          ))}
        </nav>

        <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-2.5 text-[15px]">
          <Link href="/for-artists" className="font-bold" style={{ color: "#ff6b75" }}>
            For Artists →
          </Link>
          <Link href="/contact" className="hover:underline">Επικοινωνία</Link>
          <Link href="/privacy" className="hover:underline">Απόρρητο</Link>
          <a href="https://www.instagram.com/alivemusicmag/" target="_blank" rel="noopener noreferrer" className="hover:underline">
            Instagram
          </a>
          <a href="/feed.xml" className="hover:underline">RSS</a>
        </div>
      </div>

      <div
        className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs sm:px-6 lg:px-8"
        style={{ borderTop: "1px solid var(--band-line)", color: "var(--band-fg-2)" }}
      >
        <span>© {new Date().getFullYear()} Alive Magazine</span>
        <span>
          Designed by{" "}
          <a href="https://belowthefold.gr" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
            Below The Fold
          </a>
        </span>
      </div>
    </footer>
  )
}
