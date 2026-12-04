"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, Search, X } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { ThemeToggle } from "./theme-toggle"
import Logo from "./logo"
import { useSearch } from "./search/search-provider"

const navigation = [
  { name: "首页", href: "/" },
  { name: "世界", href: "/showcase" },
  { name: "关于", href: "/about" },
  { name: "联系", href: "/contact" },
]

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const [lastScrollY, setLastScrollY] = useState(0)
  const pathname = usePathname()
  const { openSearch } = useSearch()

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      const isMobile = window.innerWidth < 768 // Check if device is mobile
      
      // Update scrolled state
      if (currentScrollY > 10) {
        setIsScrolled(true)
      } else {
        setIsScrolled(false)
      }

      // Handle header visibility - only hide after 20px scroll on mobile
      if (isMobile) {
        if (currentScrollY > 20 && currentScrollY > lastScrollY) {
          // Scrolling down and past 20px
          setIsVisible(false)
        } else {
          // Scrolling up or before 20px
          setIsVisible(true)
        }
      } else {
        // Desktop behavior
        if (currentScrollY > lastScrollY) {
          setIsVisible(false)
        } else {
          setIsVisible(true)
        }
      }

      setLastScrollY(currentScrollY)
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [lastScrollY])

  return (
    <header
      className={`fixed top-2 left-2 right-2 z-50 transition-all duration-300 header-height ${
        isScrolled ? "bg-background backdrop-blur-md shadow-sm" : "bg-transparent"
      } ${!isVisible ? "-translate-y-[80px]" : "translate-y-0"}`}
    >
      <div className="max-w-8xl mx-auto px-4 sm:px-6 h-full">
        <div className="flex justify-between items-center h-full">
          {/* Logo and Brand */}
          <div className="flex-shrink-0 flex items-center gap-3">
            {/* <Logo /> */}
            <Link
              href="/"
              className={`font-pixel p-3 text-xl tracking-widest duration-300 w-16 h-10 flex items-center justify-center bg-background/90 text-neon transition-colors border-2 border-neon shadow-[0_0_12px_-2px_hsl(var(--neon)/0.7)] ${
                isScrolled || pathname !== "/" ? "text-neon" : "text-neon"
              }`}
            >
              X100
            </Link>
          </div>
        

          {/* Desktop Navigation - Centered */}
          <nav className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 space-x-8 items-center p-2 h-10 flex items-center justify-center bg-background/90 text-primary transition-colors border border-border">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`${
                  pathname === item.href ? "text-primary font-medium border-b-[1px] border-border" : "hover:text-primary/80"
                } ${
                  isScrolled || pathname !== "/" ? "text-foreground" : "text-primary"
                } px-1 py-2 text-sm transition-colors`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Search + Theme Toggle at the end of the header */}
          <div className="flex-shrink-0 flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={openSearch}
              aria-label="搜索作品（快捷键 Ctrl 或 Command 加 K）"
              className="flex items-center gap-1.5 h-8 px-2 border border-border text-muted-foreground transition-colors hover:border-neon hover:text-neon"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span className="hidden lg:inline text-[11px] tracking-[0.14em]">搜索</span>
              <kbd className="hidden lg:inline border border-border px-1 text-[9px] tracking-widest text-muted-foreground">
                Ctrl K
              </kbd>
            </button>
            <div className="toggle-container">
              <ThemeToggle />
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden duration-300w-10 h-10 flex items-center justify-center rounded-full bg-background text-primary transition-colors">
            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              className={`${isScrolled || pathname !== "/" ? "text-primary" : "text-primary"} p-2`}
              onClick={() => setIsMenuOpen(true)}
            >
              <span className="sr-only">打开菜单</span>
              <Menu className="h-6 w-6" aria-hidden="true" />
            </motion.button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed inset-0 z-[100] bg-background backdrop-blur-lg flex flex-col min-h-screen border-2 border-neon "
          >
            <div className="p-4 flex justify-end">
              <motion.button
                whileTap={{ scale: 0.95 }}
                type="button"
                className="text-foreground p-2"
                onClick={() => setIsMenuOpen(false)}
              >
                <span className="sr-only">关闭菜单</span>
                <X className="h-6 w-6" aria-hidden="true" />
              </motion.button>
            </div>
            <nav className="flex-1 flex flex-col items-center pt-32">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`block px-4 py-3 text-3xl font-pixel ${
                    pathname === item.href ? "text-neon font-medium" : "text-foreground hover:text-neon"
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}
              <div className="mt-4">
                <ThemeToggle />
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
