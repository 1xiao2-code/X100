"use client"

import Image from "next/image"
import { ArrowRight, Camera, Globe, Award, Users } from "lucide-react"
import { motion } from "framer-motion"
import AnimatedButton from "@/components/animated-button"

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="photo-scan relative h-[50vh] w-full">
        <Image
          src="/Iceland/iceland-7.jpg?height=800&width=1920"
          alt="关于 X100"
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-black/50" />
        <motion.div
          className="absolute inset-0 flex flex-col justify-center items-center text-center p-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1 className="text-4xl md:text-5xl text-white mb-4">关于我</h1>
          <p className="text-white/90 text-lg max-w-2xl">镜头背后的人</p>
        </motion.div>
      </section>
      <div className="header-height"></div>

      {/* Bio Section */}
      <section className="py-16 px-4 md:px-8 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <motion.div
            className="photo-scan relative h-[600px] overflow-hidden"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <Image
              src="/Iceland/iceland-12.jpg?height=1200&width=800"
              alt="摄影师肖像"
              fill
              className="object-cover"
            />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl mb-6">这趟旅程</h2>
            <p className="text-foreground mb-4">
              我拍了十多年照片，去过不少地方。真正开始是在东南亚的一次长途背包旅行，那时候才明白，照片是可以
              用来讲事情的。
            </p>
            <p className="text-foreground mb-4">
              后来陆续去了三十多个国家，拍风景，也拍人和城市。作品上过《国家地理》《Condé Nast Traveler》和《Vogue》。
            </p>
            <p className="text-foreground mb-6">
              我一直觉得，照片的作用是让人与人之间多一条通路，也让人对自己所在的这个世界多一点耐心。每按下一次
              快门，我都希望它既在讲一件事，也在留下一种情绪。
            </p>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <Camera size={20} className="text-primary" />
                <span className="text-primary">Fujifilm x100vi & Leica M10</span>
              </div>
              <div className="flex items-center gap-2">
                <Globe size={20} className="text-primary" />
                <span className="text-primary">30+ 个国家</span>
              </div>
              <div className="flex items-center gap-2">
                <Award size={20} className="text-primary" />
                <span className="text-primary">获奖作品</span>
              </div>
              <div className="flex items-center gap-2">
                <Users size={20} className="text-primary" />
                <span className="text-primary">工作坊与带教</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Philosophy */}
      <section className="py-16 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <motion.h2
            className="text-3xl md:text-4xl mb-8 text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            我的想法
          </motion.h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                title: "真实",
                description:
                  "我只拍真的东西。比起摆出一个完美的场面，我更愿意在真实的场景里等那个刚好成立的瞬间。",
              },
              {
                title: "连接",
                description:
                  "照片是在人与人之间搭桥——看的人与画面里的人，不同文化之间，陌生人之间。我做的一直是这件事。",
              },
              {
                title: "尊重",
                description:
                  "每进入一个环境、面对一个人，我都尽量先把自己放低。被允许拍下来的东西，不该被随便对待。",
              },
            ].map((item, index) => (
              <motion.div
                key={item.title}
                className="text-foreground bg-card border-2 border-neon p-8 shadow-[0_0_20px_-6px_hsl(var(--neon)/0.4)]"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                whileHover={{ y: -5, transition: { duration: 0.2 } }}
              >
                <h3 className="text-neon text-xl mb-4">{item.title}</h3>
                <p className="text-foreground">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-16 px-4 md:px-8 max-w-5xl mx-auto">
        <motion.h2
          className="text-3xl md:text-4xl mb-12 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
        >
          这些年的节点
        </motion.h2>
        <div className="space-y-12">
          {[
            {
              year: "2013",
              title: "第一次个人展",
              description: "在纽约办了第一次摄影展，展的是横跨北美的风景。",
            },
            {
              year: "2015",
              title: "《国家地理》刊载",
              description: "关于原住民社群的一组照片被《国家地理》采用，这是我职业生涯里一个明确的转折点。",
            },
            {
              year: "2018",
              title: "第一本摄影集",
              description: "出版了《Perspectives》，收录了十年间旅行途中拍下的照片。",
            },
            {
              year: "2020",
              title: "开始带工作坊",
              description: "开设摄影工作坊和一对一指导，把这些年摸出来的东西讲给刚开始拍的人听。",
            },
            {
              year: "现在",
              title: "进行中的项目",
              description: "目前在做两个长期纪实项目，一个关于环境保护，一个关于地方文化的留存。",
            },
          ].map((item, index) => (
            <motion.div
              key={item.year}
              className="flex flex-col md:flex-row gap-4"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              viewport={{ once: true }}
            >
              <div className="md:w-1/4">
                <h3 className="text-xl">{item.year}</h3>
              </div>
              <div className="md:w-3/4">
                <h4 className="font-medium text-2xl mb-2">{item.title}</h4>
                <p className="text-foreground">{item.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Call to Action */}
      <section className="min-w-[90%] justify-self-center mr-4 ml-4 py-20 my-20 px-4 md:px-8 rounded-3xl border-[1px] border-border">
        <motion.div
          className="max-w-7xl mx-auto text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
        >
          <h2 className="text-primary text-3xl md:text-4xl mb-6">一起拍点什么？</h2>
          <p className="text-foreground max-w-2xl mx-auto mb-8">
            无论是想收藏冲印、购买授权，还是有一个具体的拍摄计划，都可以直接找我。
          </p>
          <AnimatedButton href="/contact" variant="primary" icon={<ArrowRight size={18} />}>
            联系我
          </AnimatedButton>
        </motion.div>
      </section>
    </div>
  )
}
