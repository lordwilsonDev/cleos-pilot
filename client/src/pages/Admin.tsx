import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Search,
  CheckCircle,
  XCircle,
  Clock,
  Download,
  Eye,
  Filter,
  Shield,
  Loader2,
  Phone,
  Mail,
  Car,
  ChevronDown,
  ChevronUp,
  Lock,
} from "lucide-react";
import type { Driver } from "../../../drizzle/schema";
import QRCode from "qrcode";

const ADMIN_PASSWORD = "cleos2024";

type FilterStatus = "all" | "pending" | "approved" | "rejected";

export default function Admin() {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: drivers = [], isLoading, refetch } = trpc.driver.list.useQuery(
    {
      search: search || undefined,
      approvalStatus: filter !== "all" ? filter : undefined,
    },
    { enabled: authenticated }
  );

  const updateStatus = trpc.driver.updateStatus.useMutation({
    onSuccess: () => { refetch(); },
    onError: (e) => toast.error(e.message),
  });

  const handleLogin = () => {
    if (password === ADMIN_PASSWORD) {
      setAuthenticated(true);
    } else {
      setPasswordError("Incorrect password. Please try again.");
    }
  };

  const handleApprove = (id: number) => {
    updateStatus.mutate({ id, status: "approved" });
    toast.success("Driver approved.");
  };

  const handleReject = (id: number) => {
    updateStatus.mutate({ id, status: "rejected" });
    toast.success("Driver rejected.");
  };

  const downloadPDF = async (driver: Driver) => {
    const verifyUrl = `${window.location.origin}/verify/${driver.qrToken}`;
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 200,
      color: { dark: "#FFD700", light: "#000000" },
    });

    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const W = 210;

    doc.setFillColor(10, 10, 10);
    doc.rect(0, 0, W, 297, "F");
    doc.setFillColor(255, 215, 0);
    doc.rect(0, 0, W, 28, "F");
    doc.setTextColor(10, 10, 10);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("CLEO'S PROFESSIONAL PILOT LLC", W / 2, 11, { align: "center" });
    doc.setFontSize(10);
    doc.text("Driver Compliance Document", W / 2, 19, { align: "center" });
    doc.setFontSize(8);
    doc.text("Gary, Indiana  •  219-290-2986", W / 2, 25, { align: "center" });

    doc.setTextColor(255, 215, 0);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("DRIVER ONBOARDING CERTIFICATE", W / 2, 42, { align: "center" });
    doc.setDrawColor(255, 215, 0);
    doc.setLineWidth(0.5);
    doc.line(20, 46, W - 20, 46);

    doc.setTextColor(240, 240, 240);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");

    const fields: [string, string][] = [
      ["Full Name", driver.fullName],
      ["Phone", driver.phone],
      ["Email", driver.email],
      ["License Number", driver.licenseNumber],
      ["License State", driver.licenseState],
      ["License Expiry", String(driver.licenseExpiry)],
      ["Vehicle Type", driver.vehicleType],
      ["License Plate", driver.vehiclePlate],
      ["Vehicle", `${driver.vehicleYear} ${driver.vehicleMake} ${driver.vehicleModel}`],
      ["Insurance Expiry", String(driver.insuranceExpiry)],
      ["Pilot Certified", driver.pilotCertified ? "YES" : "NO"],
      ["Payment Status", driver.paymentStatus === "paid" ? "PAID — $150.00" : driver.paymentStatus.toUpperCase()],
      ["Approval Status", driver.approvalStatus.toUpperCase()],
      ["Onboarded", new Date(driver.createdAt).toLocaleDateString()],
    ];

    let y = 56;
    fields.forEach(([label, value]) => {
      doc.setTextColor(160, 160, 160);
      doc.setFont("helvetica", "normal");
      doc.text(label + ":", 22, y);
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.text(value || "—", 80, y);
      y += 9;
    });

    y += 4;
    doc.setDrawColor(255, 215, 0);
    doc.line(20, y, W - 20, y);
    y += 8;
    doc.setTextColor(255, 215, 0);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text("USDOT COMPLIANCE NOTE", 22, y);
    y += 6;
    doc.setTextColor(200, 200, 200);
    doc.setFont("helvetica", "normal");
    const note = `This driver has completed USDOT-compliant onboarding as of ${new Date(driver.createdAt).toLocaleDateString()}. MC numbers deprecated January 2026 per FMCSA ruling. USDOT identification only.`;
    const lines = doc.splitTextToSize(note, W - 44);
    doc.text(lines, 22, y);
    y += lines.length * 5 + 8;

    doc.setTextColor(255, 215, 0);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("SCAN TO VERIFY COMPLIANCE", W / 2, y, { align: "center" });
    y += 4;
    doc.addImage(qrDataUrl, "PNG", W / 2 - 25, y, 50, 50);

    doc.setFillColor(255, 215, 0);
    doc.rect(0, 285, W, 12, "F");
    doc.setTextColor(10, 10, 10);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.text("Powered by Black Swan Labs  •  blackswanlabz.com", W / 2, 292, { align: "center" });

    doc.save(`cleo-pilot-${driver.fullName.replace(/\s+/g, "-").toLowerCase()}.pdf`);
  };

  // ─── Login screen ─────────────────────────────────────────────────────────

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-sm space-y-6">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center mx-auto mb-4">
              <Lock className="w-7 h-7 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-black text-foreground">Admin Dashboard</h1>
            <p className="text-muted-foreground text-sm mt-1">Cleo's Professional Pilot LLC</p>
          </div>
          <div className="bg-card border border-border/50 rounded-xl p-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm text-muted-foreground">Password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setPasswordError(""); }}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                placeholder="Enter admin password"
                className="bg-input border-border/50 text-foreground min-h-[48px]"
              />
              {passwordError && (
                <p className="text-destructive text-xs">{passwordError}</p>
              )}
            </div>
            <Button
              onClick={handleLogin}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold min-h-[48px]"
            >
              <Shield className="w-4 h-4 mr-2" /> Access Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Dashboard ────────────────────────────────────────────────────────────

  const counts = {
    all: drivers.length,
    pending: drivers.filter((d) => d.approvalStatus === "pending").length,
    approved: drivers.filter((d) => d.approvalStatus === "approved").length,
    rejected: drivers.filter((d) => d.approvalStatus === "rejected").length,
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="border-b border-border/40 px-4 py-4 sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="container flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-black">C</span>
            </div>
            <div>
              <p className="font-bold text-foreground text-sm">Admin Dashboard</p>
              <p className="text-muted-foreground text-xs">Cleo's Professional Pilot LLC</p>
            </div>
          </div>
          <button
            onClick={() => setAuthenticated(false)}
            className="text-muted-foreground hover:text-foreground text-xs border border-border/40 px-3 py-1.5 rounded transition-colors"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="flex-1 container py-6 max-w-4xl mx-auto">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {(["all", "pending", "approved", "rejected"] as FilterStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`bg-card border rounded-xl p-3 text-left transition-all ${
                filter === s ? "border-primary gold-glow-sm" : "border-border/50 hover:border-primary/30"
              }`}
            >
              <p className="text-2xl font-black text-foreground">{counts[s]}</p>
              <p className="text-muted-foreground text-xs capitalize">{s}</p>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="pl-9 bg-input border-border/50 text-foreground min-h-[48px]"
          />
        </div>

        {/* Driver list */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : drivers.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground">No drivers found.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {drivers.map((driver) => (
              <DriverCard
                key={driver.id}
                driver={driver}
                expanded={expandedId === driver.id}
                onToggle={() => setExpandedId(expandedId === driver.id ? null : driver.id)}
                onApprove={() => handleApprove(driver.id)}
                onReject={() => handleReject(driver.id)}
                onDownload={() => downloadPDF(driver)}
                isUpdating={updateStatus.isPending}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

// ─── Driver Card ─────────────────────────────────────────────────────────────

function DriverCard({
  driver,
  expanded,
  onToggle,
  onApprove,
  onReject,
  onDownload,
  isUpdating,
}: {
  driver: Driver;
  expanded: boolean;
  onToggle: () => void;
  onApprove: () => void;
  onReject: () => void;
  onDownload: () => void;
  isUpdating: boolean;
}) {
  const statusColor = {
    approved: "text-green-400 bg-green-950/40 border-green-500/30",
    rejected: "text-red-400 bg-red-950/40 border-red-500/30",
    pending: "text-yellow-400 bg-yellow-950/40 border-yellow-500/30",
  }[driver.approvalStatus];

  const paymentColor = {
    paid: "text-green-400",
    failed: "text-red-400",
    pending: "text-yellow-400",
  }[driver.paymentStatus];

  return (
    <div className="bg-card border border-border/50 rounded-xl overflow-hidden hover:border-primary/20 transition-colors">
      {/* Card header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 p-4 text-left"
      >
        <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
          <span className="text-primary font-bold text-sm">
            {driver.fullName.charAt(0).toUpperCase()}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-foreground text-sm truncate">{driver.fullName}</p>
          <p className="text-muted-foreground text-xs truncate">{driver.email}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${statusColor}`}>
            {driver.approvalStatus.toUpperCase()}
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </div>
      </button>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-border/30 p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { icon: <Phone className="w-3.5 h-3.5" />, label: "Phone", value: driver.phone },
              { icon: <Mail className="w-3.5 h-3.5" />, label: "Email", value: driver.email },
              { icon: <Car className="w-3.5 h-3.5" />, label: "Vehicle", value: `${driver.vehicleYear} ${driver.vehicleMake} ${driver.vehicleModel}` },
              { icon: <Shield className="w-3.5 h-3.5" />, label: "Plate", value: driver.vehiclePlate },
              { icon: <CheckCircle className="w-3.5 h-3.5" />, label: "Payment", value: <span className={paymentColor}>{driver.paymentStatus.toUpperCase()}</span> },
              { icon: <Clock className="w-3.5 h-3.5" />, label: "Onboarded", value: new Date(driver.createdAt).toLocaleDateString() },
            ].map(({ icon, label, value }) => (
              <div key={label} className="bg-background/50 rounded-lg p-2.5">
                <div className="flex items-center gap-1.5 text-muted-foreground mb-0.5">
                  {icon}
                  <span className="text-xs">{label}</span>
                </div>
                <p className="text-foreground font-medium text-xs truncate">{value}</p>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex gap-2 flex-wrap">
            {driver.approvalStatus !== "approved" && (
              <Button
                size="sm"
                onClick={onApprove}
                disabled={isUpdating}
                className="bg-green-600 hover:bg-green-500 text-white text-xs min-h-[36px]"
              >
                <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve
              </Button>
            )}
            {driver.approvalStatus !== "rejected" && (
              <Button
                size="sm"
                variant="outline"
                onClick={onReject}
                disabled={isUpdating}
                className="border-red-500/40 text-red-400 hover:bg-red-950/30 text-xs min-h-[36px]"
              >
                <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={onDownload}
              className="border-primary/30 text-primary hover:bg-primary/10 text-xs min-h-[36px] ml-auto"
            >
              <Download className="w-3.5 h-3.5 mr-1" /> PDF
            </Button>
            <a
              href={`/verify/${driver.qrToken}`}
              target="_blank"
              rel="noreferrer"
            >
              <Button
                size="sm"
                variant="outline"
                className="border-border/50 text-foreground text-xs min-h-[36px]"
              >
                <Eye className="w-3.5 h-3.5 mr-1" /> Verify
              </Button>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
