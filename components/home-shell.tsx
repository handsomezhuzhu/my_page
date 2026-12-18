import { Directory } from "./directory"
import { SiteHeader } from "./site-header"
import { HeroSection } from "./hero-section"
import { FeatureSections } from "./feature-sections"
import { Footer } from "./footer"

export function HomeShell() {
  return (
    <main id="top">
      <SiteHeader />
      <HeroSection />
      <Directory />
      <FeatureSections />
      <Footer />
    </main>
  )
}
