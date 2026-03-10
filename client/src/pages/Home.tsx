import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Mic, Shield, FileText, Phone, Flag, Truck, ClipboardCheck,
  MapPin, AlertTriangle, Users, Star,
} from "lucide-react";

const HERO_BG =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663054693361/8j7Gv6UMdUR3iABfZAXyut/cleos-hero-bg_d877a4e0.png";

const SERVICES = [
  {
    icon: <Flag className="w-7 h-7 text-primary" />,
    title: "Oversize Load Escort",
    description:
      "Certified pilot car services for wide loads, heavy hauls, and oversize freight. We lead and follow your convoy to ensure safe, compliant passage on any route.",
    badge: "Most Popular",
  },
  {
    icon: <Truck className="w-7 h-7 text-primary" />,
    title: "Heavy Haul Coordination",
    description:
      "End-to-end coordination for heavy equipment moves — from permit routing and utility notifications to on-site flagging and multi-state corridor management.",
    badge: null,
  },
  {
    icon: <MapPin className="w-7 h-7 text-primary" />,
    title: "Route Surveys & Permits",
    description:
      "Pre-trip route surveys to identify low clearances, weight restrictions, and road hazards. We handle permit applications so your load moves without delays.",
    badge: null,
  },
  {
    icon: <AlertTriangle className="w-7 h-7 text-primary" />,
    title: "High-Pole & Tall Load Escort",
    description:
      "Specialized high-pole escort vehicles equipped to detect overhead obstructions for loads exceeding standard height clearances on bridges and overpasses.",
    badge: null,
  },
  {
    icon: <ClipboardCheck className="w-7 h-7 text-primary" />,
    title: "USDOT Compliance Documentation",
    description:
      "Full compliance documentation for every driver — license verification, insurance validation, vehicle inspection records, and QR-coded compliance certificates.",
    badge: null,
  },
  {
    icon: <Users className="w-7 h-7 text-primary" />,
    title: "Driver Staffing & Dispatch",
    description:
      "A vetted network of professional pilot car operators available for short-notice dispatch across Indiana and surrounding states. Reliable, insured, and DOT-ready.",
    badge: null,
  },
];

export default function Home() {
  return (
    <div className="min-h-screen text-foreground flex flex-col">

      {/* ── Full-bleed hero with branding image ── */}
      <div
        className="relative flex flex-col"
        style={{
          backgroundImage: `url(${HERO_BG})`,
          backgroundSize: "cover",
          backgroundPosition: "center top",
          backgroundRepeat: "no-repeat",
          minHeight: "100svh",
        }}
      >
        {/* Dark overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.70) 50%, rgba(0,0,0,0.92) 100%)",
          }}
        />

        {/* ── Header ── */}
        <header className="relative z-10 px-4 py-4 border-b border-white/10">
          <div className="container flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shadow-lg">
                <span className="text-primary-foreground font-black text-lg">C</span>
              </div>
              <div>
                <p className="font-bold text-white text-sm leading-tight">Cleo's Professional Pilot</p>
                <p className="text-white/60 text-xs">Gary, Indiana</p>
              </div>
            </div>
            <Link href="/admin">
              <button className="text-white/70 hover:text-primary text-xs transition-colors px-3 py-1.5 rounded border border-white/20 hover:border-primary/60 backdrop-blur-sm">
                Admin
              </button>
            </Link>
          </div>
        </header>

        {/* ── Hero Content ── */}
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-12 text-center">
          {/* USDOT badge */}
          <div className="inline-flex items-center gap-2 bg-primary/20 border border-primary/50 rounded-full px-4 py-1.5 mb-8 backdrop-blur-sm">
            <Shield className="w-3.5 h-3.5 text-primary" />
            <span className="text-primary text-xs font-semibold tracking-widest uppercase">
              USDOT Compliant Onboarding
            </span>
          </div>

          <p className="text-white/80 italic text-base md:text-lg mb-6 max-w-sm font-medium">
            "The trucking industry meets professionalism"
          </p>

          <h1 className="text-3xl md:text-5xl font-black text-white mb-3 leading-tight drop-shadow-lg">
            Driver Onboarding<br />
            <span className="text-primary">Portal</span>
          </h1>

          <p className="text-white/70 text-base mb-2 max-w-md">
            Complete your onboarding in minutes.
          </p>
          <p className="text-primary font-bold text-xl mb-10 drop-shadow">
            $150 one-time fee.
          </p>

          {/* Primary CTA */}
          <Link href="/onboard">
            <Button
              size="lg"
              className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-lg px-10 py-6 rounded-xl gold-glow transition-all hover:scale-105 active:scale-95 min-h-[56px] w-full max-w-xs shadow-2xl"
            >
              <Mic className="w-5 h-5 mr-2" />
              Begin Voice Onboarding
            </Button>
          </Link>

          <p className="text-white/50 text-sm mt-4">
            Voice-guided • Secure payment • Instant verification
          </p>

          <a
            href="tel:2192902986"
            className="mt-4 inline-flex items-center gap-2 text-primary font-semibold text-sm hover:underline"
          >
            <Phone className="w-4 h-4" />
            219-290-2986 · Gary, Indiana
          </a>

          {/* Quick feature pills */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-14 w-full max-w-2xl">
            {[
              { icon: <Mic className="w-5 h-5 text-primary" />, title: "Voice-First", desc: "Speak your answers naturally. No typing required." },
              { icon: <Shield className="w-5 h-5 text-primary" />, title: "DOT Compliant", desc: "USDOT-compliant documentation generated instantly." },
              { icon: <FileText className="w-5 h-5 text-primary" />, title: "QR Verified", desc: "Get a scannable QR code proving your compliance." },
            ].map((f) => (
              <div
                key={f.title}
                className="bg-black/50 border border-white/10 rounded-xl p-5 text-left hover:border-primary/40 transition-colors backdrop-blur-sm"
              >
                <div className="w-9 h-9 bg-primary/15 rounded-lg flex items-center justify-center mb-3">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-white text-sm mb-1">{f.title}</h3>
                <p className="text-white/50 text-xs leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </main>
      </div>
      {/* ── END hero div ── */}

      {/* ── Core Services Section ── */}
      <section className="bg-[#0a0a0a] px-4 py-20">
        <div className="container max-w-5xl mx-auto">

          {/* Section header */}
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-full px-4 py-1.5 mb-5">
              <Star className="w-3.5 h-3.5 text-primary" />
              <span className="text-primary text-xs font-semibold tracking-widest uppercase">What We Do</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-white mb-4 leading-tight">
              Core Services
            </h2>
            <p className="text-white/50 text-base max-w-xl mx-auto leading-relaxed">
              Cleo's Professional Pilot LLC delivers certified, insured pilot car and escort services
              across Indiana and the Midwest — keeping your oversized loads moving safely and legally.
            </p>
            {/* Gold divider */}
            <div className="flex items-center justify-center gap-3 mt-6">
              <div className="h-px w-16 bg-primary/40" />
              <div className="w-2 h-2 rounded-full bg-primary" />
              <div className="h-px w-16 bg-primary/40" />
            </div>
          </div>

          {/* Services grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((service) => (
              <div
                key={service.title}
                className="relative group bg-white/[0.03] border border-white/10 rounded-2xl p-6 hover:border-primary/50 hover:bg-white/[0.06] transition-all duration-300"
              >
                {/* Popular badge */}
                {service.badge && (
                  <div className="absolute -top-3 left-5">
                    <span className="bg-primary text-primary-foreground text-[10px] font-bold px-3 py-1 rounded-full tracking-wide uppercase shadow-lg">
                      {service.badge}
                    </span>
                  </div>
                )}

                {/* Icon */}
                <div className="w-14 h-14 bg-primary/10 border border-primary/20 rounded-xl flex items-center justify-center mb-5 group-hover:bg-primary/20 transition-colors">
                  {service.icon}
                </div>

                <h3 className="text-white font-bold text-base mb-3 leading-snug">
                  {service.title}
                </h3>
                <p className="text-white/50 text-sm leading-relaxed">
                  {service.description}
                </p>
              </div>
            ))}
          </div>

          {/* Bottom CTA */}
          <div className="mt-16 text-center">
            <div
              className="relative rounded-2xl overflow-hidden px-8 py-10"
              style={{
                background: "linear-gradient(135deg, rgba(212,175,55,0.12) 0%, rgba(212,175,55,0.04) 100%)",
                border: "1px solid rgba(212,175,55,0.25)",
              }}
            >
              <h3 className="text-white font-black text-2xl mb-3">
                Ready to Join the Team?
              </h3>
              <p className="text-white/50 text-sm mb-7 max-w-md mx-auto">
                Complete your USDOT-compliant driver onboarding in under 10 minutes.
                Voice-guided, mobile-friendly, and secure.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Link href="/onboard">
                  <Button className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold px-8 py-5 rounded-xl gold-glow transition-all hover:scale-105 active:scale-95 min-h-[52px]">
                    <Mic className="w-4 h-4 mr-2" />
                    Start Onboarding — $150
                  </Button>
                </Link>
                <a
                  href="tel:2192902986"
                  className="inline-flex items-center gap-2 text-primary font-semibold text-sm border border-primary/30 rounded-xl px-6 py-3 hover:bg-primary/10 transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  Call 219-290-2986
                </a>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-[#050505] border-t border-white/10 px-4 py-6 text-center">
        <p className="text-white/50 text-sm">
          Questions? Call Cleo:{" "}
          <a
            href="tel:2192902986"
            className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
          >
            <Phone className="w-3.5 h-3.5" />
            219-290-2986
          </a>
        </p>
        <p className="text-white/20 text-xs mt-1">
          Powered by Black Swan Labs · blackswanlabz.com
        </p>
      </footer>

    </div>
  );
}
