export function RollingText({ children }: { children: string }) {
  return (
    <span className="roll">
      <span className="sr-only">{children}</span>
      {Array.from(children, (letter, i) => (
        <span key={i} aria-hidden="true" style={{ transitionDelay: i * 19 + "ms" }}>
          {letter === " " ? "\u00a0" : letter}
        </span>
      ))}
    </span>
  )
}
