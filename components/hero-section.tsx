import { RollingText } from "./rolling-text"
import { Orbit } from "./orbit"
import { homeLinks } from "@/lib/home-links"

export function HeroSection() {
  return (
    <section className="intro">
      <div className="marker" id="motto" tabIndex={-1} />
      <div className="marker" id="links" tabIndex={-1} />
      <div className="stage">
        <div className="hero-copy">
          <p className="caption">Personal Homepage — 个人主页</p>
          <h1 aria-label="SIMON ZHU">
            {Array.from("SIMON ZHU", (letter, i) => (
              <span key={i} aria-hidden="true" style={{ animationDelay: 130 + i * 36 + "ms" }}>
                {letter === " " ? "\u00a0" : letter}
              </span>
            ))}
          </h1>
          <p className="intro-text">独立思考，明辨是非。<br />Est. 2025 &nbsp;/&nbsp; Code &amp; Words</p>
          <div className="actions">
            <a className="split" href="#links" aria-label="All links 全部链接">
              <span><RollingText>All</RollingText></span>
              <span className="new-dot"><RollingText>Links</RollingText></span>
            </a>
            <a className="secondary" href="#about"><RollingText>About me</RollingText></a>
          </div>
          <a href="#motto" className="dive" aria-label="向下查看座右铭"><i /><RollingText>Scroll to dive in</RollingText></a>
        </div>
        <Orbit />
        <div className="summary">
          <div className="motto">
            <p className="caption">Motto / 座右铭</p>
            <blockquote><span>同是天涯沦落人</span><span>相逢何必曾相识</span></blockquote>
            <cite>白居易 · 琵琶行</cite>
            <div className="counter" aria-hidden="true">
              ~0<span className="digits">
                <span style={{ transform: `translateY(-${homeLinks.length}em)` }}>
                  {Array.from({ length: homeLinks.length + 1 }, (_, n) => <span key={n}>{n}</span>)}
                </span>
              </span>
            </div>
            <h2 className="caption">Links <small>链接</small></h2>
          </div>
          <div className="receipt">
            <div className="receipt-title"><span>Simon Zhu</span><span>Est. 2025</span></div>
            <ul>
              {homeLinks.map((link, i) => (
                <li key={link.id}>
                  <a href={link.href} target={link.id === "email" ? undefined : "_blank"} rel="noopener noreferrer">
                    <span>0{i + 1}</span><strong>{link.name}</strong>{link.isNew && <em>New</em>}
                    <i /><span>{link.label}</span>↗
                  </a>
                </li>
              ))}
            </ul>
            <div className="scan" />
          </div>
        </div>
      </div>
    </section>
  )
}
