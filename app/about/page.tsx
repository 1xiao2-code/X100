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
          src="/pixel-art/iceland.png"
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
          <p className="text-white/90 text-lg max-w-2xl">这间像素工坊的主人</p>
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
              src="/pixel-art/urban-portraits.png"
              alt="像素工坊主人"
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
            <h2 className="text-3xl md:text-4xl mb-6">这间工坊</h2>
            <p className="text-foreground mb-4">
              我拼像素拼了挺久。最早只是喜欢老游戏里那种粗糙但鲜活的画面，后来慢慢开始自己搭——
              一格一格地，把心里想的场景拼出来。
            </p>
            <p className="text-foreground mb-4">
              从赛博都市到极寒废土，从热带海岛到像素田园，我做过很多风格的世界。暗色霓虹是这里的主调，
              但每一个世界都有自己的光。
            </p>
            <p className="text-foreground mb-6">
              我一直觉得，像素画的魅力在于「克制」——用有限的格子，讲尽量多的东西。每一格我都希望它
              既在构成画面，也在留住一种情绪。
            </p>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <Camera size={20} className="text-primary" />
                <span className="text-primary">Aseprite & 手绘像素</span>
              </div>
              <div className="flex items-center gap-2">
                <Globe size={20} className="text-primary" />
                <span className="text-primary">8+ 个像素世界</span>
              </div>
              <div className="flex items-center gap-2">
                <Award size={20} className="text-primary" />
                <span className="text-primary">暗色霓虹风</span>
              </div>
              <div className="flex items-center gap-2">
                <Users size={20} className="text-primary" />
                <span className="text-primary">像素角色定制</span>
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
                title: "克制",
                description:
                  "像素画的魅力在于用有限的格子讲故事。比起堆满细节，我更愿意在简单的画面里等那个刚好成立的瞬间。",
              },
              {
                title: "连接",
                description:
                  "像素是在人和画面之间搭桥——看的人与画面里的世界，老游戏的记忆与新的表达。我做的一直是这件事。",
              },
              {
                title: "尊重",
                description:
                  "每一个像素世界都值得认真对待。被拼出来的画面，不该被随便对待。",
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
              year: "2019",
              title: "第一个像素世界",
              description: "第一次完整搭出一个像素场景，一片夜晚的旷野和一轮青月亮。",
            },
            {
              year: "2021",
              title: "转向暗色霓虹",
              description: "开始主攻暗色霓虹赛博风，赛博城市成了最常做的题材。",
            },
            {
              year: "2023",
              title: "第一套角色集",
              description: "做出第一套像素角色，霓虹街头的住民从此有了自己的故事。",
            },
            {
              year: "2025",
              title: "开始接定制",
              description: "开始接像素场景和角色的定制，把这些年摸出来的东西讲给想要的人听。",
            },
            {
              year: "现在",
              title: "进行中的项目",
              description: "目前在做两个长期系列，一个关于像素废土，一个关于像素里的日常。",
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
          <h2 className="text-primary text-3xl md:text-4xl mb-6">一起拼点什么？</h2>
          <p className="text-foreground max-w-2xl mx-auto mb-8">
            无论是想定制一组像素场景，还是想要一整套像素角色，都可以直接找我。
          </p>
          <AnimatedButton href="/contact" variant="primary" icon={<ArrowRight size={18} />}>
            联系我
          </AnimatedButton>
        </motion.div>
      </section>
    </div>
  )
}
