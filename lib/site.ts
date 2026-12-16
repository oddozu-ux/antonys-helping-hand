/**
 * Single source of truth for all site content.
 *
 * PLACEHOLDERS — replace before going live:
 *  - phoneDisplay / phoneHref  (555) 555-0123 / tel:+15555550123
 *  - email                     hello@example.com
 *  - serviceArea, serviceAreas "Maplewood" and nearby neighbourhoods
 *  - hours                     sample opening hours
 *  - pricing                   sample rates ($25 / $45 / $65 "from")
 *  - testimonials              sample reviews written for layout — NOT real customers
 */

export type NavItem = {
  label: string
  href: string
}

export type Step = {
  number: number
  title: string
  description: string
}

export type Service = {
  id: string
  title: string
  /** Short plain-language description (one or two sentences). */
  description: string
  /** lucide-react icon name suggestion, e.g. "car-front". */
  icon: string
  /** What is included, shown as a short checklist. */
  includes: string[]
}

export type PricingTier = {
  id: string
  name: string
  /** Display-ready price, e.g. "$25". */
  price: string
  /** Price qualifier, e.g. "from". */
  unit: string
  description: string
  features: string[]
  /** Highlighted middle tier. */
  popular?: boolean
}

export type Testimonial = {
  /** Sample review — placeholder copy, not a real customer. */
  quote: string
  name: string
  role: string
  location: string
  rating: number
}

export type Faq = {
  id: string
  question: string
  answer: string
}

export type Site = {
  name: string
  tagline: string
  description: string
  phoneDisplay: string
  phoneHref: string
  email: string
  hours: string
  hoursNote: string
  serviceArea: string
  serviceAreaNote: string
  serviceAreas: string[]
  nav: NavItem[]
  steps: Step[]
  services: Service[]
  pricing: PricingTier[]
  testimonials: Testimonial[]
  faqs: Faq[]
}

export const site: Site = {
  name: "Antony Helping Hand",
  tagline: "Snow cleared. Worry gone.",
  description:
    "Friendly, reliable snow shovelling and snow removal for driveways, walkways and front steps. Hand-cleared, with a flat price confirmed before the snow starts.",
  phoneDisplay: "(555) 555-0123",
  phoneHref: "tel:+15555550123",
  email: "hello@example.com",
  hours: "Monday to Saturday, 7 am – 7 pm",
  hoursNote: "Closed Sundays. Out early the day after snow.",
  serviceArea: "Maplewood and nearby neighbourhoods",
  serviceAreaNote:
    "Usually within about 15 minutes of town. Not sure if you're in the area? Call and ask — I'll tell you honestly.",
  serviceAreas: [
    "Downtown Maplewood",
    "North Maplewood",
    "South Maplewood",
    "East Maplewood",
    "West Maplewood",
    "Nearby rural routes",
  ],
  nav: [
    { label: "How it works", href: "#how-it-works" },
    { label: "Services", href: "#services" },
    { label: "Pricing", href: "#pricing" },
    { label: "Reviews", href: "#testimonials" },
    { label: "FAQ", href: "#faq" },
    { label: "Contact", href: "#contact" },
  ],
  steps: [
    {
      number: 1,
      title: "You book",
      description:
        "Call or send a quick message. Tell me what needs clearing, and I'll confirm a flat price before the snow even starts.",
    },
    {
      number: 2,
      title: "I shovel the day after snow",
      description:
        "Once the storm passes, I'm out there early — by hand, with no blowers and no shortcuts — clearing your driveway, walkway and steps.",
    },
    {
      number: 3,
      title: "You walk out to a clear path",
      description:
        "Step out to a clean path from your door to the street. If anything isn't right, tell me and I'll come back and fix it.",
    },
  ],
  services: [
    {
      id: "driveway",
      title: "Driveway shovelling",
      icon: "car-front",
      description:
        "Cleared edge to edge, with room for the car and the mail carrier. Snow is piled neatly out of the way, never behind your tires.",
      includes: [
        "Single or double driveway",
        "Snowbanks trimmed at the street",
        "Cleared the day after snow",
      ],
    },
    {
      id: "walkway",
      title: "Walkway clearing",
      icon: "footprints",
      description:
        "A clear path from your front door to the driveway or sidewalk, shoveled right down to the pavement with tidy edges.",
      includes: [
        "Front path and sidewalk",
        "Shoveled down to the pavement",
        "Tidy edges on both sides",
      ],
    },
    {
      id: "steps",
      title: "Front steps & porch",
      icon: "door-open",
      description:
        "Steps, landings and the path to your door, cleared and treated with ice melt so nobody slips on the way in.",
      includes: [
        "Steps and landing",
        "Ice melt on steps and porch",
        "Safe path to the door",
      ],
    },
    {
      id: "snow-removal",
      title: "Snow removal & ice melt",
      icon: "snowflake",
      description:
        "Heavy storms and icy mornings handled with care. I'll check with you first before anything changes, so there are never surprises.",
      includes: [
        "Heavy snow cleanup",
        "Ice melt for steps and walkways",
        "A friendly check-in after big storms",
      ],
    },
  ],
  // Sample rates for layout — swap in your own prices.
  pricing: [
    {
      id: "driveway",
      name: "Driveway",
      price: "$25",
      unit: "from",
      description: "For a clean lane from the street to the garage.",
      features: [
        "Single or double driveway",
        "Snowbanks trimmed at the street",
        "Cleared the day after snow",
      ],
    },
    {
      id: "driveway-walkway",
      name: "Driveway + walkway",
      price: "$45",
      unit: "from",
      description: "Driveway and walkway done together in one visit.",
      popular: true,
      features: [
        "Driveway, edge to edge",
        "Walkway from door to street",
        "Ice melt on the path",
        "Priority morning visit",
      ],
    },
    {
      id: "whole-property",
      name: "Whole property",
      price: "$65",
      unit: "from",
      description:
        "Driveway, walkway and front steps — everything, done in one visit.",
      features: [
        "Driveway, walkway and front steps",
        "Ice melt on steps and landings",
        "Snow piled neatly out of the way",
        "A friendly wave, included",
      ],
    },
  ],
  // SAMPLE REVIEWS — placeholder copy written for layout only.
  // Replace with real, permission-granted customer reviews before launch.
  testimonials: [
    {
      quote:
        "Antony cleared our driveway and walkway before breakfast. No blowers, no mess — just a clean path and a friendly wave.",
      name: "Margaret H.",
      role: "Driveway + walkway customer",
      location: "Maplewood",
      rating: 5,
    },
    {
      quote:
        "We're in our eighties and can't manage the steps anymore. Antony is patient, kind and always shows up the day after snow.",
      name: "David and Ruth P.",
      role: "Whole property customers",
      location: "North Maplewood",
      rating: 5,
    },
    {
      quote:
        "He treats our front steps like his own. The ice melt is always down, and I never have to worry about slipping.",
      name: "Joan M.",
      role: "Front steps & porch customer",
      location: "Maplewood",
      rating: 5,
    },
  ],
  faqs: [
    {
      id: "faq-book",
      question: "How do I book a snow clearing?",
      answer:
        "Call or send a quick message. Tell me what needs clearing, and I'll confirm a flat price before the snow even starts.",
    },
    {
      id: "faq-when",
      question: "When will you come after it snows?",
      answer:
        "I'm out early the day after a storm. If the snow keeps falling or the weather turns, I'll check with you first before anything changes.",
    },
    {
      id: "faq-cost",
      question: "How much does it cost?",
      answer:
        "Prices start at $25 for a driveway, $45 for a driveway and walkway, and $65 for a whole property. You'll always know the price before I start — no surprises.",
    },
    {
      id: "faq-blower",
      question: "Do you use a snowblower?",
      answer:
        "No. Every path is cleared by hand, so it's quieter, gentler on your lawn edges, and done with a clean edge every time.",
    },
    {
      id: "faq-unhappy",
      question: "What if I'm not happy with the job?",
      answer:
        "Tell me and I'll come back and fix it. A friendly wave and a clear path are included with every visit.",
    },
    {
      id: "faq-area",
      question: "Which areas do you cover?",
      answer:
        "Maplewood and the nearby neighbourhoods, usually within about 15 minutes. Not sure if you're in my area? Call and ask — I'll tell you honestly.",
    },
  ],
}

export default site
