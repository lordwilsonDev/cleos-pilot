import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Mic, Shield, FileText, Phone } from "lucide-react";

const HERO_BG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663054693361/8j7Gv6UMdUR3iABfZAXyut/cleos-hero-bg_d877a4e0.png";

export default function Home() {
  return (
    <div className="min-h-screen text-foreground flex flex-col">
      {/* ── Full-bleed hero with branding image ── */}
      <div
        className="relative flex flex-col min-h-screen"
        style={{
          backgroundImage: `url(${HERO_BG})`,
          backgroundSize: "cover",
          backgroundPosition: "center top",
          backgroundRepeat: "no-repeat",
        }}
      >
        {/* Dark overlay so text stays readable over the busy image */}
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
            <span className="text-primary text-xs font-semibold tracking-widest uppercase">USDOT Compliant Onboarding</span>
          </div>

          {/* Tagline from the image */}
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

          {/* Phone CTA */}
          <a
            href="tel:2192902986"
            className="mt-4 inline-flex items-center gap-2 text-primary font-semibold text-sm hover:underline"
          >
            <Phone className="w-4 h-4" />
            219-290-2986 · Gary, Indiana
          </a>

          {/* Feature cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-14 w-full max-w-2xl">
            {[
              {
                icon: <Mic className="w-5 h-5 text-primary" />,
                title: "Voice-First",
                desc: "Speak your answers naturally. No typing required.",
              },
              {
                icon: <Shield className="w-5 h-5 text-primary" />,
                title: "DOT Compliant",
                desc: "USDOT-compliant documentation generated instantly.",
              },
              {
                icon: <FileText className="w-5 h-5 text-primary" />,
                title: "QR Verified",
                desc: "Get a scannable QR code proving your compliance.",
              },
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

        {/* ── Footer ── */}
        <footer className="relative z-10 border-t border-white/10 px-4 py-5 text-center backdrop-blur-sm">
          <p className="text-white/60 text-sm">
            Questions? Call Cleo:{" "}
            <a
              href="tel:2192902986"
              className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
            >
              <Phone className="w-3.5 h-3.5" />
              219-290-2986
            </a>
          </p>
          <p className="text-white/25 text-xs mt-1">
            Powered by Black Swan Labs · blackswanlabz.com
          </p>
        </footer>
      </div>
    </div>
  );
}
