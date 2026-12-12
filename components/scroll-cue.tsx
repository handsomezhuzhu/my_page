import { ChevronsDown } from "lucide-react"
import { Reveal } from "./reveal"
import { SceneAnchor } from "./scene-anchor"

export function ScrollCue({ href, label, delay = 0 }: { href: string; label: string; delay?: number }) {
  return (
    <Reveal delay={delay} className="scroll-cue">
      <SceneAnchor adjacent href={href} aria-label={label}>
        <ChevronsDown aria-hidden="true" strokeWidth={1.25} />
      </SceneAnchor>
    </Reveal>
  )
}
