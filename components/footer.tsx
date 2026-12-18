import Image from "next/image"
import { siteConfig } from "@/lib/config"
import { CodeEdge } from "./code-field"
import { Orbit } from "./orbit"
import { RollingText } from "./rolling-text"
import { homeLinks } from "@/lib/home-links"

export function Footer() {
  const email = homeLinks.find(link => link.id === "email")!
  return (
    <footer>
      <div className="closing-track">
        <div className="outro">
          <Orbit footer />
          <div className="signoff">
            <div className="signoff-body">
              <p className="caption">Simon Zhu / Code &amp; Words</p>
              <a className="signoff-email" href={email.href}>{email.href.slice(7)} ↗</a>
              <a className="signoff-top" href="#top"><RollingText>Back to top ↑</RollingText></a>
            </div>
          </div>
        </div>
      </div>
      <div className="footer-body">
        <CodeEdge to="paper" />
        <div className="footer-main">
          <a href="#top" className="footer-brand" aria-label="SIMON ZHU 返回頂部">
            <span className="footer-mark" aria-hidden="true">S</span>
            <span className="footer-wordmark">
              <strong>SIMON ZHU</strong>
              <small>Est. 2025 / Code &amp; Words</small>
            </span>
          </a>
          <nav className="footer-links" aria-label="相關連結">
            <span className="footer-links-label">Related Links</span>
            <div className="footer-links-row">
              <a href="https://www.zzh6.com" target="_blank" rel="noopener noreferrer">
                <RollingText>www.zzh6.com</RollingText>
              </a>
              <span className="footer-sep" aria-hidden="true">｜</span>
              <a href="https://www.zhuzihan.com" target="_blank" rel="noopener noreferrer">
                <RollingText>www.zhuzihan.com</RollingText>
              </a>
            </div>
          </nav>
        </div>
        <div className="footer-legal">
          <span>© {new Date().getFullYear()} SIMON ZHU</span>
          {siteConfig.showBeian && (
            <div className="footer-beian">
              <a href={siteConfig.beian.icpUrl} target="_blank" rel="noopener noreferrer">{siteConfig.beian.icp}</a>
              <a href="https://beian.mps.gov.cn" target="_blank" rel="noopener noreferrer">
                <Image src={`${process.env.NEXT_PUBLIC_BASEPATH ?? ""}/beian.png`} alt="公安備案" width={14} height={14} />
                {siteConfig.beian.psr}
              </a>
            </div>
          )}
        </div>
      </div>
    </footer>
  )
}
