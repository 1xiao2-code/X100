"use client"

import Image from "next/image"
import { Mail, MapPin, Phone, Instagram, Twitter, Facebook, Youtube, Linkedin, Github } from "lucide-react"
import { ContactForm } from "@/components/contact-form"
import { motion } from "framer-motion"
import FeaturedCollections from "@/components/featured-collections"
import AnimatedButton from "@/components/animated-button"
import { ArrowRight } from "lucide-react"


export default function ContactPage() {
  return (
    <div className="min-h-screen">
      {/* Spacer for header
      <div className="header-height"></div> */}

       {/* Hero Section */}
      <section className="photo-scan relative h-[50vh] w-full">
        <Image
          src="/pixel-art/new-zealand.png"
          alt="联系 X100"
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
          <h1 className="text-4xl md:text-5xl text-white mb-4">联系</h1>
          <p className="text-white/90 text-lg max-w-2xl">成为你计划的一部分</p>
        </motion.div>
      </section>

      {/* Contact Section */}
      <section className="py-16 mt-20 px-4 md:px-8 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-2 gap-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-4xl md:text-5xl mb-6">说点什么</h1>
            <p className="text-foreground/80 mb-8 max-w-md">
              如果有新的项目、还没成形的想法，或者你想让我参与你的计划，随时可以聊。
            </p>

            <motion.div
              className="space-y-6 mb-8"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: {
                    staggerChildren: 0.1,
                    delayChildren: 0.3,
                  },
                },
              }}
            >
              {[
                {
                  icon: <Mail className="text-primary mt-1" size={20} />,
                  title: "邮箱",
                  // 真实收件地址。之前写的 contact@x100.com 并不存在，
                  // 访客直接发信会石沉大海 —— 这里必须是能收到信的地址。
                  content: "2721043323@qq.com",
                  href: "mailto:2721043323@qq.com",
                },
                {
                  icon: <MapPin className="text-primary mt-1" size={20} />,
                  title: "所在",
                  content: "31.9514° S, 115.8617° E",
                  href: undefined,
                },
              ].map((item) => (
                <motion.div
                  key={item.title}
                  className="flex items-start gap-4"
                  variants={{
                    hidden: { opacity: 0, y: 20 },
                    visible: { opacity: 1, y: 0 },
                  }}
                >
                  {item.icon}
                  <div>
                    <h3 className="font-medium">{item.title}</h3>
                    {item.href ? (
                      <a
                        href={item.href}
                        className="text-foreground/80 underline decoration-primary/50 decoration-1 underline-offset-4 transition-colors hover:text-neon hover:decoration-neon"
                      >
                        {item.content}
                      </a>
                    ) : (
                      <p className="text-foreground/80">{item.content}</p>
                    )}
                  </div>
                </motion.div>
              ))}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
            >
              <h3 className="text-xl mb-4">最近的动态</h3>
              <div className="flex flex-wrap gap-1">
                {[
                  { icon: <Instagram size={26} />, label: "Instagram", href: "https://github.com/lilxyzz" },
                  { icon: <Twitter size={26} />, label: "Twitter", href: "https://github.com/lilxyzz" },
                  { icon: <Facebook size={26} />, label: "Facebook", href: "https://github.com/lilxyzz" },
                  { icon: <Youtube size={26} />, label: "Youtube", href: "https://github.com/lilxyzz" },
                  // { icon: <Linkedin size={20} />, label: "Linkedin", href: "https://linkedin.com" },
                  { icon: <Github size={26} />, label: "Github", href: "https://github.com/lilxyzz" },
                ].map((item) => (
                  <motion.a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 bg-primary-secondary rounded-full transition-colors"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {item.icon}
                    {/* <span className="text-primary-foreground dark:text-primary-foreground">{item.label}</span> */}
                  </motion.a>
                ))}
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            className="bg-card text-foreground p-8 border-2 border-neon shadow-[0_0_24px_-8px_hsl(var(--neon)/0.5)]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <h2 className="text-2xl mb-6">给我留言</h2>
            <ContactForm />
          </motion.div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="min-w-[90%] justify-self-center mr-4 ml-4 py-20 my-20 px-4 md:px-8 rounded-3xl border-[1px] border-border">
        <div className="max-w-5xl mx-auto">
          <motion.h2
            className="text-3xl text-center mb-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            常见问题
          </motion.h2>

          <div className="space-y-8">
            {[
              {
                question: "你的像素图可以商用吗？",
                answer: "可以。大部分像素场景和角色都提供商用授权。看中哪一组，用下面的表单告诉我就行。",
              },
              {
                question: "接像素场景或角色定制吗？",
                answer: "接。游戏、网站、周边都做过。把项目的风格、用途和大致规模告诉我，我给你一个报价。",
              },
              {
                question: "有像素画课或工作坊吗？",
                answer: "有，线下线上都开。新的场次一般会先发出来，可以留意这边的更新。",
              },
              {
                question: "可以用在你的游戏或网站里吗？",
                answer: "可以，个人和商业授权都有。告诉我具体用途和投放范围，我这边给授权条款。",
              },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <h3 className="font-medium text-xl mb-2">{item.question}</h3>
                <p className="text-foreground/80">{item.answer}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

        {/* Featured Collections */}
      <section className="mt-20 mb-20 py-20 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl mb-4">精选世界</h2>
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
