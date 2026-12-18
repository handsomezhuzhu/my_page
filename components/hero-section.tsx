import { Orbit } from "./orbit"
import { RollingText } from "./rolling-text"

export function HeroSection() {
  return (
    <div className="intro">
      <div className="marker" id="motto" tabIndex={-1} />
      <div className="stage">
        <section className="hero-copy">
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
        </section>
        <Orbit />
        <section className="verse" aria-labelledby="verse-title">
          <h2 className="caption" id="verse-title">Motto / 座右铭</h2>
          <blockquote>
            <span>同是天涯沦落人</span>
            <span>相逢何必曾相识</span>
          </blockquote>
          <cite>白居易 · 琵琶行</cite>
        </section>
      </div>
    </div>
  )
}
