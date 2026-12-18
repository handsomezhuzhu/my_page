import { homeLinks } from "@/lib/home-links"
import { CodeField, CodeEdge } from "./code-field"
import { RollingText } from "./rolling-text"

export function FeatureSections() {
  return (
    <div className="features">
      <CodeField />
      <CodeEdge />
      <CodeEdge to="orbit" />
      <div className="chapters">
        {homeLinks.map((link, i) => (
          <section key={link.id} id={link.id} aria-labelledby={link.id + "-heading"}>
            <a href={link.href} target={link.id === "email" ? undefined : "_blank"} rel="noopener noreferrer">
              <p className="caption">00{i + 1} / {link.label} {link.isNew && <em>New</em>}</p>
              <h2 id={link.id + "-heading"}><RollingText>{link.name}</RollingText></h2>
              <span className="go"><RollingText>{link.action}</RollingText> ↗</span>
            </a>
          </section>
        ))}
      </div>
    </div>
  )
}
