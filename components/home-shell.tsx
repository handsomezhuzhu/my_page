import { SceneIntro } from "@/components/scene-intro"
import { SiteHeader } from "@/components/site-header"
import { HeroSection } from "@/components/hero-section"
import { MottoSection } from "@/components/motto-section"
import { FeatureSections } from "@/components/feature-sections"
import { NavigationLinks } from "@/components/navigation-links"
import { Footer } from "@/components/footer"

export function HomeShell() {
  return (
    <main id="top" tabIndex={-1} className="scroll-scenes relative bg-background text-foreground outline-none">
      <SceneIntro>

        {/* 暗角，保证文字可读性 */}
        <div className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.4)_100%)]" />

        {/* 胶片噪点 */}
        <div className="noise pointer-events-none fixed inset-0 z-[2]" />

        <SiteHeader />

        <section data-stage="galaxy">
          <HeroSection />
        </section>

        <section data-stage="disc" id="motto" tabIndex={-1} className="outline-none">
          <MottoSection />
        </section>

        <FeatureSections />

        <section data-stage="planet" id="links" tabIndex={-1} className="outline-none">
          <div className="link-scroll-track">
            <NavigationLinks />
          </div>
          <Footer />
        </section>
      </SceneIntro>
    </main>
  )
}
