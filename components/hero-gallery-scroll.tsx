'use client'

import { BentoCell, BentoGrid, ContainerScale, ContainerScroll } from "@/components/hero-gallery-scroll-animation"
import { Button } from "@/components/ui/button"
import AnimatedButton from "@/components/animated-button"
import { ArrowRight } from "lucide-react"
import { motion } from "framer-motion"
import { ThemeToggle } from "@/components/theme-toggle"

const IMAGES = [
  "/pixel-art/tokyo.png",
  "/pixel-art/new-zealand.png",
  "/pixel-art/bali.png",
  "/pixel-art/iceland.png",
  "/pixel-art/morocco.png",
]

export function HeroGalleryScroll() {
  return (
    <>
      {/* 手机：静态首屏。
          桌面那套 350vh 滚动 + 容器缩放，在窄屏会把文字直接压到图上，
          而且一张图铺满整屏什么也看不清。手机换成一张主图 + 居中文字，
          滑动时不做任何变形——省电，也不晕。 */}
      <section className="relative isolate flex h-[100svh] min-h-[560px] w-full items-center justify-center overflow-hidden md:hidden">
        <img
          src="/pixel-art/tokyo.png"
          alt=""
          className="absolute inset-0 -z-20 size-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/45 to-black/85" />

        <div className="relative z-10 flex w-full max-w-sm flex-col items-center px-6 text-center">
          <h1 className="font-pixel text-5xl tracking-[0.18em] text-neon [text-shadow:0_0_18px_hsl(var(--neon)/0.8),0_0_36px_hsl(var(--neon)/0.4)]">
            X100
          </h1>
          <p className="mt-6 text-sm leading-relaxed text-white/85">
            一个像素世界作品集。
            <br />
            图片本身说得比文字清楚。
          </p>

          <div className="mt-9 flex w-full flex-col gap-3">
            <AnimatedButton href="/showcase" variant="outline" icon={<ArrowRight size={16} />}>
              浏览世界
            </AnimatedButton>
            <AnimatedButton href="/about" variant="outline" icon={<ArrowRight size={16} />}>
              关于我
            </AnimatedButton>
          </div>

          <p className="mt-10 font-pixel text-[10px] tracking-[0.3em] text-white/40">向下滑动 ↓</p>
        </div>
      </section>

      {/* 桌面：原来的滚动缩放首屏 */}
      <div className="hidden md:block">
        <ContainerScroll className="h-[350vh]">
          <BentoGrid className="sticky left-0 top-0 z-0 h-screen w-full p-4">
            {IMAGES.map((imageUrl, index) => (
              <BentoCell key={index} className="overflow-hidden shadow-xl">
                <img className="size-full object-cover object-center" src={imageUrl} alt="" />
              </BentoCell>
            ))}
          </BentoGrid>

          {/* 赛博扫描线叠加层：让首屏有终端感，照片保持清晰 */}
          <div className="scanlines pointer-events-none absolute inset-0 z-[5]" aria-hidden="true" />

          <ContainerScale className="relative z-10 text-center">
            <motion.h1
              className="max-w-xl text-6xl font-pixel tracking-widest text-neon [text-shadow:0_0_20px_hsl(var(--neon)/0.8),0_0_40px_hsl(var(--neon)/0.4)]"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              X100
            </motion.h1>
            <motion.p
              className="my-6 max-w-xl text-foreground "
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              一个像素世界作品集。图片本身说得比文字清楚。
            </motion.p>
            <div className="flex items-center flex-col md:flex-row justify-center gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
              >
                <AnimatedButton href="/showcase" variant="outline" icon={<ArrowRight size={16} />}>
                  浏览世界
                </AnimatedButton>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.6 }}
              >
                <AnimatedButton href="/about" variant="outline" icon={<ArrowRight size={16} />}>
                  关于我
                </AnimatedButton>
              </motion.div>
            </div>
          </ContainerScale>
        </ContainerScroll>
      </div>
    </>
  )
}

export function HeroDemo1() {
  return (
    <ContainerScroll className="h-[350vh]">
      <BentoGrid className="sticky left-0 top-0 z-0 h-screen w-full p-4">
        {IMAGES.map((imageUrl, index) => (
          <BentoCell
            key={index}
            className="overflow-hidden rounded-3xl shadow-xl"
          >
            <img
              className="size-full object-cover object-center"
              src={imageUrl}
              alt=""
            />
          </BentoCell>
        ))}
      </BentoGrid>

      <ContainerScale className="relative z-10 text-center">
        <h1 className="max-w-xl text-5xl font-bold tracking-tighter text-slate-800">
          Your Animated Hero
        </h1>
        <p className="my-6 max-w-xl text-sm text-slate-700 md:text-base">
          Yet another hero section, this time with scroll trigger animations,
          animating the hero content with motion.
        </p>
        <div className="flex items-center justify-center gap-4">
          <AnimatedButton href="/about" variant="outline" icon={<ArrowRight size={16} />}>
              Learn more about my journey
            </AnimatedButton>
          <Button
            variant="link"
            className="bg-transparent px-4 py-2 font-medium"
          >
            Learn more
          </Button>
        </div>
      </ContainerScale>
    </ContainerScroll>
  )
}

export function HeroDemo2() {
  return (
    <ContainerScroll className="h-[350vh]">
      <BentoGrid
        variant="fourCells"
        className="sticky left-0 top-0 h-svh w-full p-4"
      >
        {IMAGES.filter((_, index) => index <= 3).map((imageUrl, index) => (
          <BentoCell
            key={index}
            className="overflow-hidden rounded-3xl shadow-xl"
          >
            <img
              className="size-full object-cover object-center"
              width="100%"
              height="100%"
              src={imageUrl}
              alt=""
            />
          </BentoCell>
        ))}
      </BentoGrid>
      <ContainerScale className="text-center">
        <h1 className="max-w-xl text-5xl font-bold tracking-tighter">
          Your Animated Hero
        </h1>
        <p className="my-6 max-w-xl text-sm text-stone-500 md:text-base">
          Yet another hero section, this time with scroll trigger animations,
          animating the hero content with motion.
        </p>
        <div className="flex items-center justify-center gap-4">
         <AnimatedButton href="/about" variant="outline" icon={<ArrowRight size={16} />}>
              Learn more about my journey
            </AnimatedButton>
          <Button
            variant="link"
            className="bg-transparent px-4 py-2 font-medium"
          >
            Learn more
          </Button>
        </div>
      </ContainerScale>
    </ContainerScroll>
  )
}

export function HeroDemo3() {
  return (
    <ContainerScroll className="h-[350vh] bg-slate-900 text-slate-100">
      <BentoGrid
        variant="threeCells"
        className="sticky left-0 top-0 h-svh w-full p-4"
      >
        {IMAGES.filter((_, index) => index <= 2).map((imageUrl, index) => (
          <BentoCell
            key={index}
            className="overflow-hidden rounded-3xl shadow-xl"
          >
            <img
              className="size-full object-cover object-center"
              width="100%"
              height="100%"
              src={imageUrl}
              alt=""
            />
          </BentoCell>
        ))}
      </BentoGrid>
      <ContainerScale className="text-center">
        <h1 className="max-w-xl text-5xl font-bold tracking-tighter">
          Your Animated Hero
        </h1>
        <p className="my-6 max-w-xl text-sm opacity-80 md:text-base">
          Yet another hero section, this time with scroll trigger animations,
          animating the hero content with motion.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Button className="bg-indigo-700 px-4 py-2 font-medium hover:bg-indigo-400">
            Get Started
          </Button>
          <Button
            variant="link"
            className="bg-transparent px-4 py-2 font-medium text-white"
          >
            Learn more
          </Button>
        </div>
      </ContainerScale>
    </ContainerScroll>
  )
}
