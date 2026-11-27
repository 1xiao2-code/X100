"use client"

import { ArrowRight } from "lucide-react"
import FeaturedCollections from "@/components/featured-collections"
import AnimatedButton from "@/components/animated-button"
import { motion } from "framer-motion"
import HeroSlider from "@/components/hero-slider"
import Image from "next/image"
import { HeroGalleryScroll } from "@/components/hero-gallery-scroll"
import { DynamicFrame } from "@/components/dynamic-frame"
import { LayoutGridDemo } from "@/components/layout-image-grid"
import RotatingText from "@/components/rotating-text"

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Spacer for header —— 只给桌面用。
          手机上首屏是整屏图，头部是透明浮在上面的；
          要是留着这 60px 占位，深色首屏顶上会露出一条浅色底，很难看。 */}
      <div className="header-height hidden md:block"></div>

      {/* Hero Section with Slider */}
      <HeroGalleryScroll />

      {/* Hero Section with Slider 
      <HeroSlider />*/}

      {/* Introduction */}
      <section id="introduction" className="mt-32 mb-20 sm:py-0 py-20 px-4 md:px-8 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-3xl md:text-4xl">
              <span>我拼出来的</span>
              <RotatingText
                texts={["像素场景", "像素角色", "像素世界", "像素光影"]}
                effect="slide"
                direction="up"
                highlight
                highlightColor="#7df9ff"
                rotationInterval={2400}
                animatePresenceMode="sync"
                pauseOnHover
                staggerFrom="last"
                staggerDuration={0.02}
                splitLevelClassName="overflow-hidden pb-0.5 sm:pb-1"
                mainClassName="text-rotate-inline"
              />
            </h2>
            <p className="text-foreground mb-6">
              每一张图都是一个小世界，用一个个像素块搭起来。我做的事情很简单：在霓虹和旷野之间，
              拼出那个值得停下来多看几秒的画面。
            </p>
            <p className="text-foreground mb-8">
              下面这些相册来自不同的像素世界，各有各的样子。
            </p>
            <AnimatedButton href="/about" variant="outline" icon={<ArrowRight size={16} />}>
              关于这间像素工坊
            </AnimatedButton>
          </motion.div>
          <motion.div
            className="photo-scan relative h-[500px] overflow-hidden"
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            viewport={{ once: true }}
          >
            <Image
              src="/pixel-art/morocco.png"
              alt="像素沙漠古城"
              fill
              className="object-cover"
            />
          </motion.div>
        </div>
      </section>

      {/* Dynamic Frame Section 
      <DynamicFrame />*/}

      {/* Layout Grid Section */}
      <LayoutGridDemo />

       {/* Call to Action */}
      <section className="z-10 min-w-[90%] justify-self-center mr-4 ml-4 py-20 lg:my-20 sm:mt-0 sm:mb-20 px-4 md:px-8 px-2 rounded-3xl border-[1px] border-border">
        <motion.div
          className="max-w-7xl mx-auto text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
        >
          <h2 className="text-primary text-3xl md:text-4xl mb-6">一起拼点什么？</h2>
          <p className="text-foreground max-w-2xl mx-auto mb-8">
            无论是想定制一组像素场景，还是想要一整套像素角色，都可以直接找我。
          </p>
          <AnimatedButton href="/contact" variant="primary" icon={<ArrowRight size={18} />}>
            联系我
          </AnimatedButton>
        </motion.div>
      </section>

      {/* Featured Collections */}
      <section id="featured" className="lg:mt-32 mb-32 px-4 md:px-8 z-10 mt-20">
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-primary text-3xl md:text-4xl mb-4">精选世界</h2>
            <p className="text-foreground max-w-2xl mx-auto">挑了几个最常被翻开的像素世界。</p>
          </motion.div>
          <FeaturedCollections />
          <motion.div
            className="text-center mt-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            viewport={{ once: true }}
          >
            <AnimatedButton href="/showcase" variant="primary" icon={<ArrowRight size={18} />}>
              查看全部世界
            </AnimatedButton>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
