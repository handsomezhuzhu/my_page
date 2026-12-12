import { Reveal } from "@/components/reveal"
import { ScrollCue } from "@/components/scroll-cue"

export function MottoSection() {
  return (
    <div className="scene-frame-motto relative z-10 flex min-h-svh flex-col items-center justify-center px-6 py-24 text-center">
      <Reveal className="motto-scroll-line">
        <p className="mb-10 font-mono text-[10px] tracking-[0.4em] text-muted-foreground/70 uppercase">
          Motto&nbsp;&nbsp;/&nbsp;&nbsp;座右銘
        </p>
      </Reveal>

      <blockquote className="on-particles font-serif text-3xl font-light leading-snug tracking-[0.12em] text-foreground/90 md:text-5xl md:leading-snug">
        <Reveal delay={100} className="motto-scroll-line motto-scroll-first">
          <p>
            同是天涯淪落人
          </p>
        </Reveal>
        <Reveal delay={210} className="motto-scroll-line motto-scroll-second mt-4 md:mt-6">
          <p>
            相逢何必曾相識
          </p>
        </Reveal>
      </blockquote>

      <Reveal delay={310} className="motto-scroll-line motto-scroll-credit">
        <cite className="mt-12 flex items-center justify-center gap-4 not-italic">
          <span className="h-px w-10 bg-foreground/25" />
          <span className="font-mono text-[10px] tracking-[0.35em] text-muted-foreground/70 uppercase">
            白居易 · 琵琶行
          </span>
          <span className="h-px w-10 bg-foreground/25" />
        </cite>
      </Reveal>
      <ScrollCue href="#github" label="查看程式碼倉庫" delay={430} />
    </div>
  )
}
