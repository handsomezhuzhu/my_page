import Image from "next/image"
import { siteConfig } from "@/lib/config"
import { Orbit } from "./orbit"
import { RollingText } from "./rolling-text"
import { homeLinks } from "@/lib/home-links"

export function Footer() {
  const email = homeLinks.find(link => link.id === "email")!
  return (
    <footer>
      <Orbit footer />
      <div className="signoff">
        <p className="caption">Simon Zhu / Code &amp; Words</p>
        <a href={email.href}>{email.href.slice(7)} ↗</a>
        <a href="#top"><RollingText>Back to top ↑</RollingText></a>
      </div>
      <div className="credits">
        <span>© {new Date().getFullYear()} Simon</span>
        {siteConfig.showBeian && (
          <>
            <a href={siteConfig.beian.icpUrl} target="_blank" rel="noopener noreferrer">{siteConfig.beian.icp}</a>
            <a href="https://beian.mps.gov.cn" target="_blank" rel="noopener noreferrer">
              <Image src="/beian.png" alt="公安备案" width={14} height={14} />
              {siteConfig.beian.psr}
            </a>
          </>
        )}
      </div>
    </footer>
  )
}
