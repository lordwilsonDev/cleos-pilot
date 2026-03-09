import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";
import {
  Search,
  CheckCircle,
  Clock,
  XCircle,
  CreditCard,
  Car,
  Shield,
  ArrowLeft,
  Loader2,
  QrCode,
} from "lucide-react";

export default function Status() {
  const [email, setEmail] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const { data: driver, isLoading, error } = trpc.driver.getByEmail.useQuery(
    { email: submittedEmail! },
    { enabled: !!submittedEmail }
  );

  const handleSearch = () => {
    if (!email.trim() || !email.includes("@")) return;
    setSubmittedEmail(email.trim().toLowerCase());
  };

  const statusConfig = {
    approved: {
      icon: <CheckCircle className="w-8 h-8 text-green-400" />,
      label: "Approved",
      description: "Your application has been approved. You are cleared to drive.",
      color: "text-green-400",
      bg: "bg-green-950/30 border-green-500/30",
    },
    pending: {
      icon: <Clock className="w-8 h-8 text-yellow-400" />,
      label: "Under Review",
      description: "Your application is being reviewed by Cleo. You will be notified once approved.",
      color: "text-yellow-400",
      bg: "bg-yellow-950/30 border-yellow-500/30",
    },
    rejected: {
      icon: <XCircle className="w-8 h-8 text-red-400" />,
      label: "Not Approved",
      description: "Your application was not approved. Please contact Cleo at 219-290-2986 for details.",
      color: "text-red-400",
      bg: "bg-red-950/30 border-red-500/30",
    },
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="border-b border-border/40 px-4 py-4">
        <div className="container flex items-center gap-3">
          <Link href="/">
            <button className="text-muted-foreground hover:text-primary transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
          </Link>
          <div>
            <h1 className="font-black text-foreground text-base">Application Status</h1>
            <p className="text-muted-foreground text-xs">Cleo's Professional Pilot LLC</p>
          </div>
        </div>
      </header>

      <main className="flex-1 container max-w-md mx-auto py-8 px-4 space-y-6">
        {/* Hero */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto">
            <Search className="w-6 h-6 text-primary" />
          </div>
          <h2 className="text-xl font-black text-foreground">Check Your Status</h2>
          <p className="text-muted-foreground text-sm">
            Enter the email address you used during onboarding to check your application status.
          </p>
        </div>

        {/* Search form */}
        <div className="bg-card border border-border/50 rounded-xl p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm text-muted-foreground">Email Address</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="your@email.com"
              className="bg-input border-border/50 text-foreground min-h-[48px]"
            />
          </div>
          <Button
            onClick={handleSearch}
            disabled={isLoading || !email.includes("@")}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold min-h-[48px]"
          >
            {isLoading ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Searching...</>
            ) : (
              <><Search className="w-4 h-4 mr-2" /> Check Status</>
            )}
          </Button>
        </div>

        {/* Result */}
        {submittedEmail && !isLoading && (
          <>
            {!driver ? (
              <div className="bg-card border border-border/50 rounded-xl p-5 text-center">
                <p className="text-muted-foreground text-sm">
                  No application found for <strong className="text-foreground">{submittedEmail}</strong>.
                </p>
                <p className="text-muted-foreground text-xs mt-2">
                  Make sure you used the same email as during onboarding, or{" "}
                  <Link href="/onboard">
                    <span className="text-primary underline cursor-pointer">start a new application</span>
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Status banner */}
                <div className={`border rounded-xl p-5 flex items-start gap-4 ${statusConfig[driver.approvalStatus].bg}`}>
                  {statusConfig[driver.approvalStatus].icon}
                  <div>
                    <p className={`font-bold text-base ${statusConfig[driver.approvalStatus].color}`}>
                      {statusConfig[driver.approvalStatus].label}
                    </p>
                    <p className="text-muted-foreground text-sm mt-0.5">
                      {statusConfig[driver.approvalStatus].description}
                    </p>
                  </div>
                </div>

                {/* Driver info card */}
                <div className="bg-card border border-border/50 rounded-xl p-5 space-y-3">
                  <h3 className="font-bold text-foreground text-sm">Application Details</h3>
                  <div className="space-y-2.5">
                    {[
                      { icon: <Shield className="w-4 h-4 text-primary" />, label: "Name", value: driver.fullName },
                      { icon: <CreditCard className="w-4 h-4 text-primary" />, label: "License", value: `${driver.licenseNumber} (${driver.licenseState})` },
                      { icon: <Car className="w-4 h-4 text-primary" />, label: "Vehicle", value: `${driver.vehicleYear} ${driver.vehicleMake} ${driver.vehicleModel}` },
                      {
                        icon: <CreditCard className="w-4 h-4 text-primary" />,
                        label: "Payment",
                        value: (
                          <span className={driver.paymentStatus === "paid" ? "text-green-400" : "text-yellow-400"}>
                            {driver.paymentStatus === "paid" ? "Paid — $150.00" : "Pending"}
                          </span>
                        ),
                      },
                      {
                        icon: <Clock className="w-4 h-4 text-primary" />,
                        label: "Submitted",
                        value: new Date(driver.createdAt).toLocaleDateString(),
                      },
                    ].map(({ icon, label, value }) => (
                      <div key={label} className="flex items-start gap-3">
                        <div className="mt-0.5">{icon}</div>
                        <div>
                          <p className="text-muted-foreground text-xs">{label}</p>
                          <p className="text-foreground text-sm font-medium">{value}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Verify link if approved */}
                {driver.approvalStatus === "approved" && (
                  <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 text-center">
                    <QrCode className="w-6 h-6 text-primary mx-auto mb-2" />
                    <p className="text-foreground font-semibold text-sm">Your Compliance QR Code</p>
                    <p className="text-muted-foreground text-xs mt-1 mb-3">
                      Share this link with DOT officers or clients to verify your credentials.
                    </p>
                    <a
                      href={`/verify/${driver.qrToken}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block bg-primary text-primary-foreground font-bold text-sm px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
                    >
                      View Verification Page
                    </a>
                  </div>
                )}

                {/* Payment pending CTA */}
                {driver.paymentStatus !== "paid" && (
                  <div className="bg-yellow-950/20 border border-yellow-500/30 rounded-xl p-4 text-center">
                    <p className="text-yellow-400 font-semibold text-sm">Payment Required</p>
                    <p className="text-muted-foreground text-xs mt-1 mb-3">
                      Complete your $150 onboarding fee to finalize your application.
                    </p>
                    <Link href={`/onboard?resume=${driver.id}`}>
                      <Button className="bg-primary text-primary-foreground font-bold text-sm min-h-[40px]">
                        Complete Payment
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Help footer */}
        <div className="text-center text-muted-foreground text-xs pt-4">
          Need help?{" "}
          <a href="tel:2192902986" className="text-primary hover:underline">
            Call Cleo: 219-290-2986
          </a>
        </div>
      </main>
    </div>
  );
}
