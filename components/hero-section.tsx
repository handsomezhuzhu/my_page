import { Orbit } from "./orbit"
import { RollingText } from "./rolling-text"
import { VerseTypewriter } from "./verse-typewriter"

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
          <p className="intro-text">Est. 2025 &nbsp;/&nbsp; Code &amp; Words</p>
          <div className="actions">
            <p className="split motto-badge" aria-label="独立思考，明辨是非">
              <span><RollingText>独立思考</RollingText></span>
              <span className="motto-light"><RollingText>明辨是非</RollingText></span>
            </p>
          </div>
          <a href="#motto" className="dive" aria-label="向下查看琵琶行诗句"><i /><RollingText>Scroll to dive in</RollingText></a>
        </section>
        <Orbit />
        <VerseTypewriter />
        <canvas className="curtain" aria-hidden="true" hidden />
      </div>
    </div>
  )
}
