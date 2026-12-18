import { SiteHeader } from "./site-header"
import { HeroSection } from "./hero-section"
import { FeatureSections } from "./feature-sections"
import { Footer } from "./footer"

export function HomeShell() {
  return (
    <main id="top">
      <SiteHeader />
      <HeroSection />
      <FeatureSections />
      <Footer />
    </main>
  )
}
