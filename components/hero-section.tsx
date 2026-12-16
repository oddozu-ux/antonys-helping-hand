import { Phone, Snowflake } from "lucide-react"

import EdgeBlurMarqueeHero from "@/components/ui/edge-blur-marquee-hero"
import { site } from "@/lib/site"

// One list per row, each row drifting its own way.
// Photos are the site owner's own snow-shovelling pictures, served same-origin
// from /public/images (WebGL can load them without CORS issues).
// Row 3 repeats snow-1 at the end, exactly as requested.
const rowImages = [
  [
    { src: "/images/snow-1.png", alt: "Red shovel pushing fresh snow along a path" },
    { src: "/images/snow-2.png", alt: "Blue shovel lifting snow on a city sidewalk" },
    { src: "/images/snow-3.png", alt: "Red shovel clearing deep snow from above" },
  ],
  [
    { src: "/images/snow-4.png", alt: "Person shovelling snow beside snowy evergreens" },
    { src: "/images/snow-5.png", alt: "Shovel in snow at golden sunset" },
    { src: "/images/snow-6.png", alt: "Worker in hi-vis clearing a snowy walkway" },
  ],
  [
    { src: "/images/snow-7.png", alt: "Blue shovel with wooden handle on a driveway" },
    { src: "/images/snow-8.png", alt: "Person carrying a full shovel of snow outside a front door" },
    { src: "/images/snow-1.png", alt: "Red shovel pushing fresh snow along a path" },
  ],
]

const HEADLINE = "Snow cleared. Worry gone."
const SUBHEADLINE =
  "Friendly, reliable snow shovelling for your driveway, steps and walkway. We look after you, so you can stay warm inside."

// Hero for the landing page. A Server Component: the marquee itself is the
// client component; the headline, copy and buttons are rendered here and
// passed in as children so the hero can offer a second (tap-to-call) button.
export default function HeroSection() {
  return (
    <section id="hero" aria-labelledby="hero-heading" className="relative w-full">
      <div className="h-svh min-h-[640px] w-full">
        <EdgeBlurMarqueeHero
          rowImages={rowImages}
          rows={3}
          speed={22}
          hoverPause
          draggable
          backdrop
          backdropOpacity={94}
          backdropBlur={12}
          background="#F5FAF1"
          backdropColor="#F5FAF1"
          headlineColor="#14261A"
          subheadlineColor="#3E5546"
          buttonColor="#1F5130"
          buttonTextColor="#FFFFFF"
          rainbow={25}
          headline={HEADLINE}
          subheadline={SUBHEADLINE}
          buttonText="Get a free quote"
          headlineAs="h1"
          contentWidth={720}
          phoneCardWidth={150}
          phoneCardHeight={115}
        >
          <div className="flex w-full flex-col items-center gap-4 sm:gap-5">
            <h1
              id="hero-heading"
              className="m-0 text-4xl leading-[1.08] font-bold tracking-tight text-balance text-[#14261A] sm:text-5xl md:text-6xl lg:text-7xl"
            >
              {HEADLINE}
            </h1>
            <p className="m-0 text-lg leading-relaxed text-pretty text-[#3E5546] sm:text-xl md:text-2xl">
              {SUBHEADLINE}
            </p>
            <div className="mt-1 flex w-full flex-col gap-3 sm:mt-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
              <a
                href="#contact"
                className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#1F5130] px-8 text-lg font-semibold text-white no-underline transition-colors duration-200 hover:bg-[#17402a] sm:w-auto"
              >
                <Snowflake className="size-6 shrink-0" aria-hidden="true" focusable="false" />
                Get a free quote
              </a>
              <a
                href={site.phoneHref}
                className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full border-2 border-[#1F5130] bg-white/95 px-8 text-lg font-semibold text-[#1F5130] no-underline transition-colors duration-200 hover:bg-[#EAF5E4] sm:w-auto"
              >
                <Phone className="size-6 shrink-0" aria-hidden="true" focusable="false" />
                Call us: {site.phoneDisplay}
              </a>
            </div>
          </div>
        </EdgeBlurMarqueeHero>
      </div>
    </section>
  )
}
