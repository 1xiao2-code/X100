import type { Metadata } from "next"
import { Inter, Silkscreen } from "next/font/google"
import localFont from "next/font/local"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import Header from "@/components/header"
import Footer from "@/components/footer"
import SoundEffects from "@/components/sound-effects"
import SafariThemeColor from "@/components/safari-theme-color"
import X100CameraPet from "@/components/x100-camera-pet"
import BootScreen from "@/components/boot-screen"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

// 像素风标题字体：拉丁字母、数字用 Silkscreen（8-bit 像素字形）。
// 中文像素字没有免费的 Google Fonts 选项，汉字会回退到系统无衬线字体，
// 配合霓虹发光 + 字距，视觉上已具备游戏感。
const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-pixel",
})

// 精品点阵体 9×9（BoutiqueBitmap9x9）：开源中文像素点阵字体（SIL OFL 1.1），
// 全站文字统一用它，含简繁中文、日文假名、颜文字等 12858 字符。
// 由 TTF 转 woff2（fonttools），regular 398KB + bold 377KB，可接受。
const boutiqueBitmap = localFont({
  src: [
    {
      path: "../public/fonts/BoutiqueBitmap9x9.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/fonts/BoutiqueBitmap9x9-Bold.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-boutique",
  display: "swap",
})

export const metadata: Metadata = {
  title: "X100 | 摄影作品集",
  description: "一个摄影作品集：风光、人像、街头与日常，按相册分组。",
  // Set initial theme-color meta tag for iOS Safari
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={`${inter.variable} ${silkscreen.variable} ${boutiqueBitmap.variable}`} suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <BootScreen />
          <SafariThemeColor />
          <SoundEffects />
          <Header />
          <main>{children}</main>
          <Footer />
          <X100CameraPet />
        </ThemeProvider>
      </body>
    </html>
  )
}
