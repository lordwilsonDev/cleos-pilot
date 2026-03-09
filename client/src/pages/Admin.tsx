import { useState, useCallback } from "react";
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
  Shield,
  Loader2,
  Phone,
  Mail,
  Car,
  ChevronDown,
  ChevronUp,
  Lock,
  BarChart3,
  Users,
  DollarSign,
  TrendingUp,
  FileArchive,
  Image,
  X,
  RefreshCw,
} from "lucide-react";
import type { Driver } from "../../../drizzle/schema";
import QRCode from "qrcode";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";

const TABS = ["drivers", "analytics"] as const;
type Tab = (typeof TABS)[number];
type FilterStatus = "all" | "pending" | "approved" | "rejected";

// ─── PDF generation helper ────────────────────────────────────────────────────

async function generateDriverPDF(driver: Driver): Promise<Uint8Array> {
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const buf: ArrayBuffer = doc.output("arraybuffer") as any;
  return new Uint8Array(buf);
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Admin() {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("drivers");
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [bulkExporting, setBulkExporting] = useState(false);

  const verifyPassword = trpc.admin.verifyPassword.useMutation({
    onSuccess: () => setAuthenticated(true),
    onError: () => setPasswordError("Incorrect password. Please try again."),
  });

  const { data: drivers = [], isLoading, refetch } = trpc.driver.list.useQuery(
    { search: search || undefined, approvalStatus: filter !== "all" ? filter : undefined },
    { enabled: authenticated }
  );

  const { data: stats } = trpc.admin.getStats.useQuery(undefined, { enabled: authenticated && activeTab === "analytics" });

  const updateStatus = trpc.driver.updateStatus.useMutation({
    onSuccess: () => refetch(),
    onError: (e) => toast.error(e.message),
  });

  const sendApproval = trpc.admin.sendApprovalEmail.useMutation({
    onSuccess: () => toast.success("Approval notification sent."),
    onError: () => toast.error("Failed to send notification."),
  });

  const handleLogin = () => {
    if (!password) { setPasswordError("Please enter the admin password."); return; }
    verifyPassword.mutate({ password });
  };

  const handleApprove = (driver: Driver) => {
    updateStatus.mutate({ id: driver.id, status: "approved" });
    sendApproval.mutate({ driverId: driver.id });
    toast.success("Driver approved and notified.");
  };

  const handleReject = (id: number) => {
    updateStatus.mutate({ id, status: "rejected" });
    toast.success("Driver rejected.");
  };

  const downloadSinglePDF = async (driver: Driver) => {
    const bytes = await generateDriverPDF(driver);
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cleo-pilot-${driver.fullName.replace(/\s+/g, "-").toLowerCase()}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const bulkExportPDFs = async () => {
    const approved = drivers.filter((d) => d.approvalStatus === "approved");
    if (approved.length === 0) { toast.error("No approved drivers to export."); return; }
    setBulkExporting(true);
    try {
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      for (const driver of approved) {
        const bytes = await generateDriverPDF(driver);
        zip.file(`${driver.fullName.replace(/\s+/g, "-").toLowerCase()}.pdf`, bytes);
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cleo-pilot-approved-drivers-${new Date().toISOString().slice(0, 10)}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${approved.length} driver PDFs.`);
    } catch (err) {
      toast.error("Export failed. Please try again.");
    } finally {
      setBulkExporting(false);
    }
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
              {passwordError && <p className="text-destructive text-xs">{passwordError}</p>}
            </div>
            <Button
              onClick={handleLogin}
              disabled={verifyPassword.isPending}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold min-h-[48px]"
            >
              {verifyPassword.isPending ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Verifying...</>
              ) : (
                <><Shield className="w-4 h-4 mr-2" /> Access Dashboard</>
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const counts = {
    all: drivers.length,
    pending: drivers.filter((d) => d.approvalStatus === "pending").length,
    approved: drivers.filter((d) => d.approvalStatus === "approved").length,
    rejected: drivers.filter((d) => d.approvalStatus === "rejected").length,
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-primary"
            onClick={() => setLightboxUrl(null)}
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Document"
            className="max-w-full max-h-[90vh] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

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
          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              className="text-muted-foreground hover:text-primary p-1.5 rounded transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setAuthenticated(false)}
              className="text-muted-foreground hover:text-foreground text-xs border border-border/40 px-3 py-1.5 rounded transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Tab nav */}
      <div className="border-b border-border/40">
        <div className="container flex">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-sm font-semibold capitalize transition-colors ${
                activeTab === tab
                  ? "text-primary border-b-2 border-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab === "drivers" ? <><Users className="w-4 h-4 inline mr-1.5" />Drivers</> : <><BarChart3 className="w-4 h-4 inline mr-1.5" />Analytics</>}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-1 container py-6 max-w-4xl mx-auto">
        {activeTab === "analytics" ? (
          <AnalyticsTab stats={stats} />
        ) : (
          <DriversTab
            drivers={drivers}
            isLoading={isLoading}
            search={search}
            setSearch={setSearch}
            filter={filter}
            setFilter={setFilter}
            counts={counts}
            expandedId={expandedId}
            setExpandedId={setExpandedId}
            onApprove={handleApprove}
            onReject={handleReject}
            onDownload={downloadSinglePDF}
            onBulkExport={bulkExportPDFs}
            bulkExporting={bulkExporting}
            isUpdating={updateStatus.isPending}
            onImageClick={setLightboxUrl}
          />
        )}
      </main>
    </div>
  );
}

// ─── Drivers Tab ──────────────────────────────────────────────────────────────

function DriversTab({
  drivers, isLoading, search, setSearch, filter, setFilter, counts,
  expandedId, setExpandedId, onApprove, onReject, onDownload, onBulkExport,
  bulkExporting, isUpdating, onImageClick,
}: {
  drivers: Driver[];
  isLoading: boolean;
  search: string;
  setSearch: (v: string) => void;
  filter: FilterStatus;
  setFilter: (v: FilterStatus) => void;
  counts: Record<FilterStatus, number>;
  expandedId: number | null;
  setExpandedId: (id: number | null) => void;
  onApprove: (d: Driver) => void;
  onReject: (id: number) => void;
  onDownload: (d: Driver) => void;
  onBulkExport: () => void;
  bulkExporting: boolean;
  isUpdating: boolean;
  onImageClick: (url: string) => void;
}) {
  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(["all", "pending", "approved", "rejected"] as FilterStatus[]).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`bg-card border rounded-xl p-3 text-left transition-all ${
              filter === s ? "border-primary" : "border-border/50 hover:border-primary/30"
            }`}
          >
            <p className="text-2xl font-black text-foreground">{counts[s]}</p>
            <p className="text-muted-foreground text-xs capitalize">{s}</p>
          </button>
        ))}
      </div>

      {/* Search + bulk export */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="pl-9 bg-input border-border/50 text-foreground min-h-[48px]"
          />
        </div>
        <Button
          onClick={onBulkExport}
          disabled={bulkExporting}
          variant="outline"
          className="border-primary/30 text-primary hover:bg-primary/10 min-h-[48px] px-3"
          title="Bulk export approved drivers as ZIP"
        >
          {bulkExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileArchive className="w-4 h-4" />}
        </Button>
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
              onApprove={() => onApprove(driver)}
              onReject={() => onReject(driver.id)}
              onDownload={() => onDownload(driver)}
              isUpdating={isUpdating}
              onImageClick={onImageClick}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Analytics Tab ────────────────────────────────────────────────────────────

function AnalyticsTab({ stats }: { stats?: {
  total: number; thisMonth: number; totalRevenue: number;
  approvedCount: number; rejectedCount: number; pendingCount: number;
  approvalRate: number; monthly: { month: string; signups: number; revenue: number }[];
} | null }) {
  if (!stats) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const statCards = [
    { label: "Total Revenue", value: `$${stats.totalRevenue.toLocaleString()}`, icon: <DollarSign className="w-5 h-5" />, color: "text-primary" },
    { label: "Total Drivers", value: stats.total, icon: <Users className="w-5 h-5" />, color: "text-blue-400" },
    { label: "This Month", value: stats.thisMonth, icon: <TrendingUp className="w-5 h-5" />, color: "text-green-400" },
    { label: "Approval Rate", value: `${stats.approvalRate}%`, icon: <CheckCircle className="w-5 h-5" />, color: "text-emerald-400" },
  ];

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3">
        {statCards.map(({ label, value, icon, color }) => (
          <div key={label} className="bg-card border border-border/50 rounded-xl p-4">
            <div className={`${color} mb-2`}>{icon}</div>
            <p className="text-2xl font-black text-foreground">{value}</p>
            <p className="text-muted-foreground text-xs mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Status breakdown */}
      <div className="bg-card border border-border/50 rounded-xl p-4">
        <h3 className="font-bold text-foreground text-sm mb-4">Application Status Breakdown</h3>
        <div className="space-y-3">
          {[
            { label: "Approved", count: stats.approvedCount, color: "bg-green-500" },
            { label: "Pending", count: stats.pendingCount, color: "bg-yellow-500" },
            { label: "Rejected", count: stats.rejectedCount, color: "bg-red-500" },
          ].map(({ label, count, color }) => (
            <div key={label}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-muted-foreground">{label}</span>
                <span className="text-foreground font-semibold">{count}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full ${color} rounded-full transition-all`}
                  style={{ width: stats.total > 0 ? `${(count / stats.total) * 100}%` : "0%" }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Monthly signups chart */}
      <div className="bg-card border border-border/50 rounded-xl p-4">
        <h3 className="font-bold text-foreground text-sm mb-4">Monthly Signups (Last 6 Months)</h3>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={stats.monthly} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
            <XAxis dataKey="month" tick={{ fill: "#888", fontSize: 11 }} />
            <YAxis tick={{ fill: "#888", fontSize: 11 }} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: "#111", border: "1px solid #FFD70040", borderRadius: 8 }}
              labelStyle={{ color: "#FFD700" }}
              itemStyle={{ color: "#fff" }}
            />
            <Bar dataKey="signups" fill="#FFD700" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Monthly revenue chart */}
      <div className="bg-card border border-border/50 rounded-xl p-4">
        <h3 className="font-bold text-foreground text-sm mb-4">Monthly Revenue (Last 6 Months)</h3>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={stats.monthly} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
            <XAxis dataKey="month" tick={{ fill: "#888", fontSize: 11 }} />
            <YAxis tick={{ fill: "#888", fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
            <Tooltip
              contentStyle={{ background: "#111", border: "1px solid #FFD70040", borderRadius: 8 }}
              labelStyle={{ color: "#FFD700" }}
              itemStyle={{ color: "#fff" }}
              formatter={(v: number) => [`$${v}`, "Revenue"]}
            />
            <Line type="monotone" dataKey="revenue" stroke="#FFD700" strokeWidth={2} dot={{ fill: "#FFD700", r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ─── Driver Card ──────────────────────────────────────────────────────────────

function DriverCard({
  driver, expanded, onToggle, onApprove, onReject, onDownload, isUpdating, onImageClick,
}: {
  driver: Driver;
  expanded: boolean;
  onToggle: () => void;
  onApprove: () => void;
  onReject: () => void;
  onDownload: () => void;
  isUpdating: boolean;
  onImageClick: (url: string) => void;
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

  const docs = driver.documentUrls as { licensePhoto?: string; insuranceCard?: string; vehiclePhoto?: string } | null;

  return (
    <div className="bg-card border border-border/50 rounded-xl overflow-hidden hover:border-primary/20 transition-colors">
      <button onClick={onToggle} className="w-full flex items-center gap-3 p-4 text-left">
        <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
          <span className="text-primary font-bold text-sm">{driver.fullName.charAt(0).toUpperCase()}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-foreground text-sm truncate">{driver.fullName}</p>
          <p className="text-muted-foreground text-xs truncate">{driver.email}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${statusColor}`}>
            {driver.approvalStatus.toUpperCase()}
          </span>
          {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-border/30 p-4 space-y-4">
          {/* Details grid */}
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
                <div className="flex items-center gap-1.5 text-muted-foreground mb-0.5">{icon}<span className="text-xs">{label}</span></div>
                <p className="text-foreground font-medium text-xs truncate">{value}</p>
              </div>
            ))}
          </div>

          {/* Document viewer */}
          {docs && (docs.licensePhoto || docs.insuranceCard || docs.vehiclePhoto) && (
            <div>
              <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
                <Image className="w-3.5 h-3.5" /> Uploaded Documents
              </p>
              <div className="flex gap-2 flex-wrap">
                {[
                  { url: docs.licensePhoto, label: "License" },
                  { url: docs.insuranceCard, label: "Insurance" },
                  { url: docs.vehiclePhoto, label: "Vehicle" },
                ].filter(({ url }) => !!url).map(({ url, label }) => (
                  <button
                    key={label}
                    onClick={() => onImageClick(url!)}
                    className="relative group rounded-lg overflow-hidden border border-border/50 hover:border-primary/50 transition-colors"
                  >
                    <img
                      src={url!}
                      alt={label}
                      className="w-20 h-20 object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Eye className="w-4 h-4 text-white" />
                    </div>
                    <p className="text-xs text-center text-muted-foreground py-1 bg-card">{label}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 flex-wrap">
            {driver.approvalStatus !== "approved" && (
              <Button size="sm" onClick={onApprove} disabled={isUpdating}
                className="bg-green-600 hover:bg-green-500 text-white text-xs min-h-[36px]">
                <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve
              </Button>
            )}
            {driver.approvalStatus !== "rejected" && (
              <Button size="sm" variant="outline" onClick={onReject} disabled={isUpdating}
                className="border-red-500/40 text-red-400 hover:bg-red-950/30 text-xs min-h-[36px]">
                <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={onDownload}
              className="border-primary/30 text-primary hover:bg-primary/10 text-xs min-h-[36px] ml-auto">
              <Download className="w-3.5 h-3.5 mr-1" /> PDF
            </Button>
            <a href={`/verify/${driver.qrToken}`} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline" className="border-border/50 text-foreground text-xs min-h-[36px]">
                <Eye className="w-3.5 h-3.5 mr-1" /> Verify
              </Button>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
