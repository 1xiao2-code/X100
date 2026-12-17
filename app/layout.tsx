import type { Metadata, Viewport } from "next"
import { Inter, Silkscreen } from "next/font/google"
import localFont from "next/font/local"
// 全局样式入口：globals.css 只放 Tailwind 指令、设计令牌和 @layer 基础层，
// 其余按模块拆到 app/styles/。这里的顺序就是层叠顺序，别随意调换。
import "./globals.css"
import "./styles/site.css"
import "./styles/react-bits.css"
import "./styles/x100-readout.css"
import "./styles/x100-pet.css"
import "./styles/boot.css"
import "./styles/background.css"
import "./styles/audio.css"
import "./styles/hitstop.css"
import "./styles/arcade.css"
import "./styles/mobile.css"
import "./styles/search.css"
import { ThemeProvider } from "@/components/theme-provider"
import Header from "@/components/header"
import Footer from "@/components/footer"
import SoundEffects from "@/components/sound-effects"
import SafariThemeColor from "@/components/safari-theme-color"
import X100CameraPet from "@/components/x100-camera-pet"
import ContraArcade from "@/components/arcade/contra-arcade"
import BootScreen from "@/components/boot-screen"
import PixelBackground from "@/components/pixel-background"
import ChiptuneBgm from "@/components/chiptune-bgm"
import HitStop from "@/components/hit-stop"
import SearchProvider from "@/components/search/search-provider"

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

// 站点绝对地址：环境变量是唯一真相源，缺省回退 localhost，
// 避免构建期 new URL(undefined) 直接抛错。去掉可能残留的结尾斜杠。
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "")

const SITE_NAME = "X100"
const SITE_TITLE = "X100 | 像素世界"
const SITE_DESCRIPTION =
  "一个像素世界作品集：赛博都市、像素旷野、热带海岛与像素角色，按主题分组。"

export const metadata: Metadata = {
  // 有它，OG 图 / canonical 里的相对路径才会自动补成绝对地址。
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    locale: "zh_CN",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
}

// 手机上三件事：不缩放成 980px 宽的桌面版、刘海屏留出安全区、
// 状态栏跟着主题变色。viewportFit: cover 让页面画到屏幕边缘，
// 再由 CSS 的 env(safe-area-inset-*) 把内容往回挪。
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={`${inter.variable} ${silkscreen.variable} ${boutiqueBitmap.variable}`} suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {/* 全站动态背景（像素星点 + 呼吸网格）垫在最底层 */}
          <PixelBackground />
          {/* 搜索弹层挂在这里而不是 Header 内部：Header 有 translate 变换，
              会把 fixed 子元素一起带走。Provider 同时负责 Ctrl+K / 斜杠 快捷键。 */}
          <SearchProvider>
            <BootScreen />
            <HitStop />
            <ChiptuneBgm />
            <SafariThemeColor />
            <SoundEffects />
            <Header />
            <main>{children}</main>
            <Footer />
            <X100CameraPet />
            <ContraArcade />
          </SearchProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
