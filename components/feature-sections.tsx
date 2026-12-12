import { ArrowUpRight, Mail } from "lucide-react"
import type { CSSProperties } from "react"
import { homeLinks } from "@/lib/home-links"
import { Reveal } from "./reveal"
import { ScrollCue } from "./scroll-cue"

export function FeatureSections() {
  return homeLinks.map((feature, i) => {
    const next = homeLinks[i + 1]
    const email = feature.href.startsWith("mailto:")
    const Icon = email ? Mail : ArrowUpRight
    return (
      <section
        key={feature.id}
        id={feature.id}
        data-stage={feature.shape}
        tabIndex={-1}
        className="feature-stage outline-none"
        style={{ "--feature-accent": feature.accent } as CSSProperties}
        aria-labelledby={feature.id + "-title"}
      >
        <div className="feature-frame relative z-10 flex min-h-svh flex-col items-center text-center">
          <div className="on-particles">
            <Reveal className="feature-label">
              <p className="flex items-center justify-center gap-4 font-mono text-[11px] tracking-[0.35em]">
                {String(i + 1).padStart(2, "0")}
                <span className="h-px w-10 bg-current opacity-50" />
                {feature.label}
              </p>
            </Reveal>
            <Reveal className="feature-title" delay={100}>
              <h2 id={feature.id + "-title"} className="my-4 font-serif font-light leading-none tracking-[0.04em]">
                {feature.name}
              </h2>
            </Reveal>
            <Reveal className="feature-action" delay={180}>
              <a
                className="mt-3 inline-flex min-h-11 items-center gap-2 border-b border-current/40 text-sm tracking-[0.14em] transition-colors hover:text-white"
                href={feature.href}
                target={email ? undefined : "_blank"}
                rel={email ? undefined : "noopener noreferrer"}
              >
                {feature.action}
                <Icon size={16} strokeWidth={1.4} aria-hidden="true" />
              </a>
            </Reveal>
          </div>
          <ScrollCue href={next ? "#" + next.id : "#links"} label={next ? "查看" + next.label : "查看链接"} />
        </div>
      </section>
    )
  })
}
