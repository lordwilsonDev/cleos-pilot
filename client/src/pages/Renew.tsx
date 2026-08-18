import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import {
  ArrowLeft,
  RefreshCw,
  Search,
  Loader2,
  CheckCircle,
  Upload,
  CreditCard,
  Car,
  Shield,
  AlertTriangle,
} from "lucide-react";
import type { Driver } from "../../../drizzle/schema";

export default function Renew() {
  const [, navigate] = useLocation();
  const [step, setStep] = useState<"lookup" | "confirm" | "updating">("lookup");
  const [email, setEmail] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [renewFields, setRenewFields] = useState({
    licenseExpiry: "",
    insuranceExpiry: "",
    vehicleYear: "",
    vehicleMake: "",
    vehicleModel: "",
    vehiclePlate: "",
  });

  const { data: driver, isLoading } = trpc.driver.getByEmail.useQuery(
    { email: submittedEmail! },
    { enabled: !!submittedEmail }
  );

  const createCheckout = trpc.driver.createCheckout.useMutation({
    onSuccess: (data) => {
      if (data.url) {
        toast.success("Redirecting to payment...");
        window.location.assign(data.url);
      }
    },
    onError: (e) => toast.error(e.message),
  });

  const handleLookup = () => {
    if (!email.includes("@")) return;
    setSubmittedEmail(email.trim().toLowerCase());
  };

  const handleRenew = () => {
    if (!driver) return;
    createCheckout.mutate({
      driverId: driver.id,
      email: driver.email,
      name: driver.fullName,
    });
  };

  const isExpired = (dateStr: string | Date | null) => {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date();
  };

  const expiryWarnings = driver ? [
    isExpired(driver.licenseExpiry) && "Driver's license has expired",
    isExpired(driver.insuranceExpiry) && "Insurance has expired",
  ].filter(Boolean) : [];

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
            <h1 className="font-black text-foreground text-base">Renew Onboarding</h1>
            <p className="text-muted-foreground text-xs">Cleo's Professional Pilot LLC</p>
          </div>
        </div>
      </header>

      <main className="flex-1 container max-w-md mx-auto py-8 px-4 space-y-6">
        {/* Hero */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto">
            <RefreshCw className="w-6 h-6 text-primary" />
          </div>
          <h2 className="text-xl font-black text-foreground">Driver Renewal</h2>
          <p className="text-muted-foreground text-sm">
            Update your documents and renew your compliance status with a $150 renewal fee.
          </p>
        </div>

        {/* Step 1: Email lookup */}
        {step === "lookup" && (
          <div className="bg-card border border-border/50 rounded-xl p-5 space-y-4">
            <h3 className="font-bold text-foreground text-sm">Find Your Account</h3>
            <div className="space-y-1.5">
              <label className="text-sm text-muted-foreground">Email Address</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLookup()}
                placeholder="your@email.com"
                className="bg-input border-border/50 text-foreground min-h-[48px]"
              />
            </div>
            <Button
              onClick={handleLookup}
              disabled={isLoading || !email.includes("@")}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold min-h-[48px]"
            >
              {isLoading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Searching...</>
              ) : (
                <><Search className="w-4 h-4 mr-2" /> Find Account</>
              )}
            </Button>

            {submittedEmail && !isLoading && !driver && (
              <p className="text-muted-foreground text-sm text-center">
                No account found for <strong className="text-foreground">{submittedEmail}</strong>.{" "}
                <Link href="/onboard">
                  <span className="text-primary underline cursor-pointer">Start new application</span>
                </Link>
              </p>
            )}

            {driver && (
              <div className="border border-primary/20 rounded-xl p-4 space-y-3 bg-primary/5">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-primary" />
                  <p className="text-foreground font-semibold text-sm">Account Found</p>
                </div>
                <div className="space-y-1.5 text-sm">
                  {[
                    { icon: <Shield className="w-3.5 h-3.5 text-primary" />, label: "Name", value: driver.fullName },
                    { icon: <Car className="w-3.5 h-3.5 text-primary" />, label: "Vehicle", value: `${driver.vehicleYear} ${driver.vehicleMake} ${driver.vehicleModel}` },
                    {
                      icon: <CreditCard className="w-3.5 h-3.5 text-primary" />,
                      label: "Status",
                      value: (
                        <span className={
                          driver.approvalStatus === "approved" ? "text-green-400" :
                          driver.approvalStatus === "rejected" ? "text-red-400" : "text-yellow-400"
                        }>
                          {driver.approvalStatus.toUpperCase()}
                        </span>
                      ),
                    },
                  ].map(({ icon, label, value }) => (
                    <div key={label} className="flex items-center gap-2">
                      {icon}
                      <span className="text-muted-foreground">{label}:</span>
                      <span className="text-foreground font-medium">{value}</span>
                    </div>
                  ))}
                </div>

                {expiryWarnings.length > 0 && (
                  <div className="bg-yellow-950/30 border border-yellow-500/30 rounded-lg p-3 space-y-1">
                    {expiryWarnings.map((w, i) => (
                      <div key={i} className="flex items-center gap-2 text-yellow-400 text-xs">
                        <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                        {w}
                      </div>
                    ))}
                  </div>
                )}

                <Button
                  onClick={() => setStep("confirm")}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold min-h-[44px] mt-2"
                >
                  <RefreshCw className="w-4 h-4 mr-2" /> Proceed to Renewal
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Confirm renewal */}
        {step === "confirm" && driver && (
          <div className="space-y-4">
            <div className="bg-card border border-border/50 rounded-xl p-5 space-y-4">
              <h3 className="font-bold text-foreground text-sm">Renewal Summary</h3>
              <p className="text-muted-foreground text-sm">
                You are renewing the compliance status for <strong className="text-foreground">{driver.fullName}</strong>.
                A $150 renewal fee is required.
              </p>

              <div className="bg-background/50 rounded-lg p-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Driver Renewal Fee</span>
                  <span className="text-foreground font-bold">$150.00</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Driver</span>
                  <span className="text-foreground">{driver.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Vehicle</span>
                  <span className="text-foreground">{driver.vehicleYear} {driver.vehicleMake} {driver.vehicleModel}</span>
                </div>
              </div>

              <div className="bg-blue-950/20 border border-blue-500/20 rounded-lg p-3">
                <p className="text-blue-300 text-xs">
                  After payment, contact Cleo at <strong>219-290-2986</strong> to submit updated documents (new license photo, insurance card, vehicle photo).
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setStep("lookup")}
                className="flex-1 border-border/50 text-foreground min-h-[48px]"
              >
                <ArrowLeft className="w-4 h-4 mr-2" /> Back
              </Button>
              <Button
                onClick={handleRenew}
                disabled={createCheckout.isPending}
                className="flex-2 flex-1 bg-primary text-primary-foreground hover:bg-primary/90 font-bold min-h-[48px]"
              >
                {createCheckout.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
                ) : (
                  <><CreditCard className="w-4 h-4 mr-2" /> Pay $150 to Renew</>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Help footer */}
        <div className="text-center text-muted-foreground text-xs pt-4">
          Questions?{" "}
          <a href="tel:2192902986" className="text-primary hover:underline">
            Call Cleo: 219-290-2986
          </a>
        </div>
      </main>
    </div>
  );
}
