import { useState } from "react";
import { useParams } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  Shield,
  Phone,
  Loader2,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

export default function Verify() {
  const params = useParams<{ token: string }>();
  const token = params.token || "";
  const [view, setView] = useState<"dot" | "business">("dot");

  const { data: driver, isLoading } = trpc.driver.getByToken.useQuery(
    { token },
    { enabled: !!token }
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-10 h-10 text-primary animate-spin mx-auto" />
          <p className="text-muted-foreground text-sm">Verifying driver credentials...</p>
        </div>
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center space-y-4 max-w-sm">
          <XCircle className="w-14 h-14 text-destructive mx-auto" />
          <h1 className="text-2xl font-bold text-foreground">Driver Not Found</h1>
          <p className="text-muted-foreground text-sm">
            This verification link is invalid or the driver record does not exist.
          </p>
        </div>
      </div>
    );
  }

  const isCompliant = driver.approvalStatus === "approved" && driver.paymentStatus === "paid";
  const insuranceExpiry = new Date(String(driver.insuranceExpiry));
  const licenseExpiry = new Date(String(driver.licenseExpiry));
  const now = new Date();
  const insuranceValid = insuranceExpiry > now;
  const licenseValid = licenseExpiry > now;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="border-b border-border/40 px-4 py-4">
        <div className="container flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-black">C</span>
          </div>
          <div>
            <p className="font-bold text-foreground text-sm">Cleo's Professional Pilot LLC</p>
            <p className="text-muted-foreground text-xs">Driver Verification Portal</p>
          </div>
        </div>
      </header>

      {/* View toggle */}
      <div className="border-b border-border/40">
        <div className="container flex">
          <button
            onClick={() => setView("dot")}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${
              view === "dot"
                ? "text-primary border-b-2 border-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Shield className="w-4 h-4 inline mr-1.5" />
            DOT Verification
          </button>
          <button
            onClick={() => setView("business")}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${
              view === "business"
                ? "text-primary border-b-2 border-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Business Profile
          </button>
        </div>
      </div>

      <main className="flex-1 container py-6 max-w-lg mx-auto">
        {view === "dot" ? (
          <div className="space-y-5">
            {/* Compliance status banner */}
            <div
              className={`rounded-xl p-5 border-2 text-center ${
                isCompliant
                  ? "bg-green-950/30 border-green-500/50"
                  : "bg-red-950/30 border-red-500/50"
              }`}
            >
              {isCompliant ? (
                <>
                  <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-2" />
                  <h2 className="text-xl font-black text-green-400">CURRENTLY COMPLIANT</h2>
                  <p className="text-green-300/70 text-xs mt-1">
                    Verified onboarding complete
                  </p>
                </>
              ) : (
                <>
                  <AlertCircle className="w-10 h-10 text-yellow-400 mx-auto mb-2" />
                  <h2 className="text-xl font-black text-yellow-400">PENDING VERIFICATION</h2>
                  <p className="text-yellow-300/70 text-xs mt-1">
                    Onboarding in progress
                  </p>
                </>
              )}
            </div>

            {/* Driver details */}
            <div className="bg-card border border-border/50 rounded-xl p-5 space-y-3">
              <h3 className="font-bold text-foreground text-sm uppercase tracking-wide text-primary mb-4">
                Driver Information
              </h3>
              {[
                ["Driver Name", driver.fullName],
                ["License State", driver.licenseState],
                ["License Number", driver.licenseNumber],
                ["Vehicle Plate", driver.vehiclePlate],
                ["Vehicle", `${driver.vehicleYear} ${driver.vehicleMake} ${driver.vehicleModel}`],
                ["Vehicle Type", driver.vehicleType],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between items-center py-1 border-b border-border/20 last:border-0">
                  <span className="text-muted-foreground text-sm">{label}</span>
                  <span className="text-foreground font-semibold text-sm">{value}</span>
                </div>
              ))}
            </div>

            {/* Status indicators */}
            <div className="bg-card border border-border/50 rounded-xl p-5 space-y-3">
              <h3 className="font-bold text-foreground text-sm uppercase tracking-wide text-primary mb-4">
                Compliance Status
              </h3>
              <StatusRow
                label="Insurance Status"
                value={insuranceValid ? "VALID" : "EXPIRED"}
                valid={insuranceValid}
                sub={`Expires: ${insuranceExpiry.toLocaleDateString()}`}
              />
              <StatusRow
                label="License Status"
                value={licenseValid ? "VALID" : "EXPIRED"}
                valid={licenseValid}
                sub={`Expires: ${licenseExpiry.toLocaleDateString()}`}
              />
              <StatusRow
                label="Pilot Certified"
                value={driver.pilotCertified ? "YES" : "NO"}
                valid={driver.pilotCertified}
              />
              <StatusRow
                label="Payment"
                value={driver.paymentStatus === "paid" ? "PAID" : "PENDING"}
                valid={driver.paymentStatus === "paid"}
              />
              <div className="flex justify-between items-center py-1 border-b border-border/20 last:border-0">
                <span className="text-muted-foreground text-sm">Onboarded</span>
                <span className="text-foreground font-semibold text-sm">
                  {new Date(driver.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Business profile */}
            <div className="bg-primary/10 border border-primary/30 rounded-xl p-6 text-center">
              <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center mx-auto mb-4">
                <span className="text-primary-foreground font-black text-2xl">C</span>
              </div>
              <h2 className="text-xl font-black text-foreground mb-1">
                Cleo's Professional Pilot LLC
              </h2>
              <p className="text-primary font-semibold text-sm mb-3">
                Verified, Insured & DOT-Compliant Pilot Car Service
              </p>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Professional oversize load pilot car escort service based in Gary, Indiana. Serving the Midwest and nationwide.
              </p>
            </div>

            <div className="bg-card border border-border/50 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Phone className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Contact</p>
                  <a href="tel:2192902986" className="text-primary font-bold hover:underline">
                    219-290-2986
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Shield className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Service Area</p>
                  <p className="text-foreground font-semibold text-sm">Midwest / National</p>
                </div>
              </div>
            </div>

            <div className="bg-card border border-border/50 rounded-xl p-5">
              <h3 className="font-bold text-foreground text-sm mb-3">This Driver</h3>
              <p className="text-muted-foreground text-sm">
                <span className="text-foreground font-semibold">{driver.fullName}</span> is a
                verified driver operating under Cleo's Professional Pilot LLC.
              </p>
              {isCompliant && (
                <div className="flex items-center gap-2 mt-3 text-green-400 text-sm">
                  <CheckCircle className="w-4 h-4" />
                  <span>Fully compliant and cleared for escort operations</span>
                </div>
              )}
            </div>

            <a href="tel:2192902986">
              <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold min-h-[52px] rounded-xl">
                <Phone className="w-4 h-4 mr-2" />
                Book a Pilot Car Escort — Call Cleo
              </Button>
            </a>
          </div>
        )}
      </main>

      <footer className="border-t border-border/40 px-4 py-4 text-center">
        <p className="text-muted-foreground/40 text-xs">
          Powered by Black Swan Labs · blackswanlabz.com
        </p>
      </footer>
    </div>
  );
}

function StatusRow({
  label,
  value,
  valid,
  sub,
}: {
  label: string;
  value: string;
  valid: boolean;
  sub?: string;
}) {
  return (
    <div className="flex justify-between items-center py-1 border-b border-border/20 last:border-0">
      <div>
        <p className="text-muted-foreground text-sm">{label}</p>
        {sub && <p className="text-muted-foreground/60 text-xs">{sub}</p>}
      </div>
      <span
        className={`font-bold text-sm px-2 py-0.5 rounded text-xs ${
          valid
            ? "bg-green-950/50 text-green-400 border border-green-500/30"
            : "bg-red-950/50 text-red-400 border border-red-500/30"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
