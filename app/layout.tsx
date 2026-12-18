import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"

const favicon = `${process.env.NEXT_PUBLIC_BASEPATH ?? ""}/favicon.ico`
const sans = Geist({ subsets: ["latin"], variable: "--sans" })
const mono = Geist_Mono({ subsets: ["latin"], variable: "--mono" })

export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" } as const

export const metadata: Metadata = {
  title: "SIMON ZHU",
  description: "同是天涯淪落人，相逢何必曾相識",
  icons: { icon: favicon, apple: favicon },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-HK">
      <body className={`${sans.variable} ${mono.variable}`}>{children}</body>
    </html>
  )
}
