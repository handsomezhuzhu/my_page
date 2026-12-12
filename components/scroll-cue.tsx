import { ChevronsDown } from "lucide-react"
import { Reveal } from "./reveal"

export function ScrollCue({ href, label, delay = 0 }: { href: string; label: string; delay?: number }) {
  return (
    <Reveal delay={delay} className="scroll-cue">
      <a href={href} aria-label={label}>
        <ChevronsDown aria-hidden="true" strokeWidth={1.25} />
      </a>
    </Reveal>
  )
}
