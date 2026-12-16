import Header from "@/components/site/header"
import HeroSection from "@/components/hero-section"
import HowItWorks from "@/components/site/how-it-works"
import Services from "@/components/site/services"
import { PricingSection1 } from "@/components/ui/pricing-section-1"
import Testimonials from "@/components/site/testimonials"
import Faq from "@/components/site/faq"
import ContactCta from "@/components/site/contact-cta"
import Footer from "@/components/site/footer"

/**
 * Single-page landing site.
 * Order: sticky Header → Hero (EdgeBlurMarqueeHero demo) → How it works →
 * Services → Pricing (PricingSection1) → Testimonials → FAQ →
 * Contact / call-to-action → Footer.
 * Sections between Header and Footer sit inside <main id="main-content">,
 * which is the target of the skip-to-content link in app/layout.tsx.
 */
export default function Home() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <HeroSection />
        <HowItWorks />
        <Services />
        <PricingSection1 />
        <Testimonials />
        <Faq />
        <ContactCta />
      </main>
      <Footer />
    </>
  )
}
