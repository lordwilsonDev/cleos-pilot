import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Mic, Shield, FileText, CheckCircle, Phone } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="border-b border-border/40 px-4 py-4">
        <div className="container flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-black text-lg">C</span>
            </div>
            <div>
              <p className="font-bold text-foreground text-sm leading-tight">Cleo's Professional Pilot</p>
              <p className="text-muted-foreground text-xs">Gary, Indiana</p>
            </div>
          </div>
          <Link href="/admin">
            <button className="text-muted-foreground hover:text-primary text-xs transition-colors px-3 py-1.5 rounded border border-border/40 hover:border-primary/40">
              Admin
            </button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-16 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-full px-4 py-1.5 mb-8">
          <Shield className="w-3.5 h-3.5 text-primary" />
          <span className="text-primary text-xs font-semibold tracking-wide uppercase">USDOT Compliant Onboarding</span>
        </div>

        {/* Logo mark */}
        <div className="relative mb-8">
          <div className="w-24 h-24 rounded-full border-2 border-primary gold-glow flex items-center justify-center mx-auto">
            <span className="text-primary font-black text-4xl" style={{ fontFamily: 'Inter, sans-serif' }}>C</span>
          </div>
          <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-primary rounded-full flex items-center justify-center">
            <CheckCircle className="w-4 h-4 text-primary-foreground" />
          </div>
        </div>

        <h1 className="text-4xl md:text-5xl font-black text-foreground mb-4 leading-tight">
          Driver Onboarding<br />
          <span className="text-primary">Portal</span>
        </h1>

        <p className="text-muted-foreground text-lg mb-2 max-w-md">
          Complete your onboarding in minutes.
        </p>
        <p className="text-primary font-bold text-xl mb-10">
          $150 one-time fee.
        </p>

        {/* CTA */}
        <Link href="/onboard">
          <Button
            size="lg"
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-lg px-10 py-6 rounded-xl gold-glow transition-all hover:scale-105 active:scale-95 min-h-[56px] w-full max-w-xs"
          >
            <Mic className="w-5 h-5 mr-2" />
            Begin Voice Onboarding
          </Button>
        </Link>

        <p className="text-muted-foreground text-sm mt-4">
          Voice-guided • Secure payment • Instant verification
        </p>

        {/* Features */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-16 w-full max-w-2xl">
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
              className="bg-card border border-border/50 rounded-xl p-5 text-left hover:border-primary/30 transition-colors"
            >
              <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center mb-3">
                {f.icon}
              </div>
              <h3 className="font-semibold text-foreground text-sm mb-1">{f.title}</h3>
              <p className="text-muted-foreground text-xs leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/40 px-4 py-6 text-center">
        <p className="text-muted-foreground text-sm">
          Questions? Call Cleo:{" "}
          <a
            href="tel:2192902986"
            className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
          >
            <Phone className="w-3.5 h-3.5" />
            219-290-2986
          </a>
        </p>
        <p className="text-muted-foreground/40 text-xs mt-2">
          Powered by Black Swan Labs · blackswanlabz.com
        </p>
      </footer>
    </div>
  );
}
