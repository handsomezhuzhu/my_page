import { Reveal } from "@/components/reveal"

export function HeroSection() {
  return (
    <div className="relative z-10 flex min-h-svh flex-col justify-center px-6 md:px-10 lg:px-16">
      <div className="on-particles max-w-3xl -translate-y-6 md:-translate-y-10">
        <Reveal>
          <p className="hero-kicker mb-8 flex items-center gap-4 font-mono text-[10px] tracking-[0.28em] text-muted-foreground/80 uppercase">
            <span className="status-led" />
            Personal homepage / 个人主页
          </p>
        </Reveal>

        <Reveal delay={150}>
          <h1 className="hero-title font-serif text-[12vw] leading-[0.95] font-light tracking-[0.02em] text-foreground sm:text-6xl md:text-8xl lg:text-[8.5rem]">
            SIMON&nbsp;ZHU
          </h1>
        </Reveal>

        <Reveal delay={300}>
          <div className="mt-10 flex items-center gap-5">
            <span className="h-px flex-1 bg-gradient-to-r from-foreground/25 to-transparent" />
            <p className="font-mono text-[10px] leading-relaxed tracking-[0.22em] text-muted-foreground/70 uppercase">
              Est. 2025&nbsp;&nbsp;·&nbsp;&nbsp;Code / Words / Cosmos
            </p>
          </div>
        </Reveal>

        <Reveal delay={450}>
          <p className="mt-8 max-w-md font-serif text-base leading-loose tracking-[0.1em] text-foreground/80 md:text-lg">
            独立思考，明辨是非。<span className="ml-2 text-accent">↗</span>
          </p>
        </Reveal>
      </div>

      {/* 滚动提示：底部居中的倒三角，与 9q.hk 一致 */}
      <Reveal delay={700} className="scroll-cue">
        <a href="#motto" aria-label="向下查看">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path
              d="M5 9.5 12 16l7-6.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M8 9.5 12 13l4-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth=".75"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity=".45"
            />
          </svg>
        </a>
      </Reveal>
    </div>
  )
}
