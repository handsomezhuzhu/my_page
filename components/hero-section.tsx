import { Reveal } from "@/components/reveal"
import { ScrollCue } from "@/components/scroll-cue"

export function HeroSection() {
  return (
    <div className="scene-frame-hero relative z-10 flex min-h-svh flex-col justify-center px-6 md:px-10 lg:px-16">
      <div className="hero-scroll-copy on-particles max-w-2xl -translate-y-6 md:-translate-y-10">
        <Reveal>
          <p className="mb-8 flex items-center gap-4 font-mono text-[10px] tracking-[0.4em] text-muted-foreground/80 uppercase">
            <span className="h-px w-10 bg-foreground/30" />
            Personal&nbsp;Homepage&nbsp;—&nbsp;個人主頁
          </p>
        </Reveal>

        <Reveal delay={110}>
          <h1 className="font-serif text-[12vw] leading-[0.95] font-light tracking-[0.08em] text-foreground sm:text-6xl md:text-7xl lg:text-8xl">
            <span className="hero-title-word">SIMON</span>
            &nbsp;
            <span className="hero-title-word">ZHU</span>
          </h1>
        </Reveal>

        <Reveal delay={230}>
          <div className="mt-10 flex items-center gap-5">
            <span className="h-px flex-1 bg-gradient-to-r from-foreground/25 to-transparent" />
            <p className="font-mono text-[10px] leading-relaxed tracking-[0.3em] text-muted-foreground/70 uppercase">
              Est.&nbsp;2025&nbsp;&nbsp;/&nbsp;&nbsp;Code&nbsp;&&nbsp;Words
            </p>
          </div>
        </Reveal>

        <Reveal delay={340}>
          <p className="mt-8 max-w-md font-serif text-base leading-loose tracking-[0.1em] text-foreground/80 md:text-lg">
            獨立思考，明辨是非。
          </p>
        </Reveal>
      </div>

      <ScrollCue href="#motto" label="向下查看" delay={500} />
    </div>
  )
}
