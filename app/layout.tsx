import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono, Noto_Serif_SC } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" })
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" })
const notoSerifSC = Noto_Serif_SC({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-serif",
})

export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" } as const

export const metadata: Metadata = {
  title: "SIMON ZHU",
  description: "同是天涯沦落人，相逢何必曾相识",
  icons: {
    icon: "/favicon.ico",
    apple: "/favicon.ico",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${notoSerifSC.variable} font-serif antialiased`}
      >
        <noscript><style>{'.text-reveal[data-phase="ready"] > .text-reveal-content { opacity: 1 !important; transform: none !important; filter: none !important; pointer-events: auto !important; }'}</style></noscript>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
