"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import { Search, Sun, Moon, Menu, X } from "lucide-react"
import { useState, useEffect, useSyncExternalStore } from "react"
import { SearchModal } from "@/components/search/SearchModal"

const NAV_LINKS = [
  { label: "Culture", href: "/culture", color: "#a8dadc" },
  { label: "Opinions", href: "/opinions", color: "#e9c46a" },
  { label: "Liveshows", href: "/liveshows", color: "#f4a261" },
  { label: "(A) Live With", href: "/alivewith", color: "#06d6a0" },
  { label: "Reviews", href: "/reviews", color: "#2a9d8f" },
  { label: "Spotlight", href: "/spotlight", color: "#e63946" },
  { label: "Interviews", href: "/interviews", color: "#c77dff" },
]

/** Wordmark for the dark top bar: "alive" with a red full stop. */
function BarLogo({ size = "text-[32px]" }: { size?: string }) {
  return (
    <span
      className={`${size} font-black leading-none tracking-[-0.05em] select-none`}
      style={{ fontFamily: "var(--font-urbanist)", color: "var(--band-fg)" }}
    >
      alive<span style={{ color: "#e63946" }}>.</span>
    </span>
  )
}

/**
 * `sections`: slugs of the categories that exist. A menu link is only shown when its category
 * exists (with or without articles yet), so the menu never links to a missing page.
 *
 * Layout: a fixed dark bar (logo, search, theme, menu) and, under it, a category strip that
 * scrolls with the page. On phones the strip scrolls sideways; the menu button opens every link.
 */
export function Navbar({ sections }: { sections: string[] | null }) {
  const pathname = usePathname()
  const links = sections ? NAV_LINKS.filter((link) => sections.includes(link.href.slice(1))) : NAV_LINKS
  const { theme, setTheme } = useTheme()
  // true only in the browser, so the theme icon never mismatches the server render
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false)
  const [open, setOpen] = useState(false)
  // Close the menu when the page changes
  const [menuPath, setMenuPath] = useState(pathname)
  if (pathname !== menuPath) {
    setMenuPath(pathname)
    setOpen(false)
  }
  const [searchOpen, setSearchOpen] = useState(false)

  // Cmd+K to open search
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => { document.body.style.overflow = "" }
  }, [open])

  const iconButton = "flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/10"

  return (
    <>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <header className="fixed top-0 left-0 right-0 z-50" style={{ backgroundColor: "var(--band)", color: "var(--band-fg)" }}>
        <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label="Alive Magazine — αρχική" className="shrink-0">
            <BarLogo />
          </Link>

          <div className="flex items-center gap-1">
            <Link
              href="/for-artists"
              className="mr-2 hidden rounded-full px-4 py-2 text-sm font-bold text-white transition-opacity hover:opacity-90 sm:inline-block"
              style={{ backgroundColor: "#e63946" }}
            >
              For Artists
            </Link>
            <button onClick={() => setSearchOpen(true)} aria-label="Αναζήτηση" className={iconButton}>
              <Search size={19} />
            </button>
            {mounted && (
              <button
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label={theme === "dark" ? "Φωτεινό θέμα" : "Σκοτεινό θέμα"}
                className={iconButton}
              >
                {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
              </button>
            )}
            <button
              className={`${iconButton} lg:hidden`}
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Κλείσιμο μενού" : "Μενού"}
              aria-expanded={open}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {/* Space for the fixed bar */}
      <div className="h-14 shrink-0" aria-hidden />

      {/* Category strip */}
      <nav aria-label="Κατηγορίες" style={{ borderBottom: "1px solid var(--border)", backgroundColor: "var(--bg)" }}>
        <div className="mx-auto flex h-12 max-w-[1240px] items-center gap-6 overflow-x-auto whitespace-nowrap px-4 [scrollbar-width:none] sm:px-6 lg:px-8">
          {links.map((link) => {
            const active = pathname.startsWith(link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className="flex shrink-0 items-center gap-2 py-3 text-[17px] font-semibold uppercase tracking-[0.02em] transition-colors hover:text-[#e63946]"
                style={{
                  fontFamily: "var(--font-condensed)",
                  color: "var(--fg)",
                  boxShadow: active ? `inset 0 -3px 0 ${link.color}` : undefined,
                }}
              >
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: link.color }} />
                {link.label}
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Full-screen menu (phones and tablets) */}
      <div
        className="fixed inset-0 z-40 flex flex-col lg:hidden"
        style={{
          backgroundColor: "var(--bg)",
          opacity: open ? 1 : 0,
          pointerEvents: open ? "auto" : "none",
          transition: "opacity 0.25s ease",
        }}
        aria-hidden={!open}
      >
        <div className="h-14 shrink-0" />
        <nav aria-label="Μενού" className="flex flex-1 flex-col overflow-y-auto px-6 py-6">
          {[...links, { label: "For Artists", href: "/for-artists", color: "#e63946" }].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
              className="flex items-center gap-4 py-3 text-[40px] font-extrabold uppercase leading-none"
              style={{
                fontFamily: "var(--font-condensed)",
                borderBottom: "1px solid var(--border)",
                color: link.href === "/for-artists" ? "#e63946" : "var(--fg)",
              }}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: link.color }} />
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  )
}
