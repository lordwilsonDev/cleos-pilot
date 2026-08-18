import { useEffect, useState, useRef } from "react";
import { useSearch, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { CheckCircle, Download, QrCode, Phone, Loader2, Clock3 } from "lucide-react";
import QRCode from "qrcode";
import type { Driver } from "../../../drizzle/schema";

export default function Success() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const sessionId = params.get("session_id") || "";

  const [qrDataUrl, setQrDataUrl] = useState("");
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { data: driver, isLoading } = trpc.driver.getBySession.useQuery(
    { sessionId },
    {
      enabled: !!sessionId,
      retry: 3,
      retryDelay: 2000,
      refetchInterval: (query) => query.state.data?.paymentStatus === "paid" ? false : 2000,
      refetchIntervalInBackground: false,
    }
  );

  const verifyUrl = driver
    ? `${window.location.origin}/verify/${driver.qrToken}`
    : "";

  // Generate QR code
  useEffect(() => {
    if (!verifyUrl) return;
    QRCode.toDataURL(verifyUrl, {
      width: 256,
      margin: 2,
      color: { dark: "#FFD700", light: "#000000" },
    }).then(setQrDataUrl);
  }, [verifyUrl]);

  // Generate PDF
  const generatePDF = async () => {
    if (!driver || !qrDataUrl) return;
    setPdfGenerating(true);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const W = 210;

      // Black background
      doc.setFillColor(10, 10, 10);
      doc.rect(0, 0, W, 297, "F");

      // Gold header bar
      doc.setFillColor(255, 215, 0);
      doc.rect(0, 0, W, 28, "F");

      // Header text
      doc.setTextColor(10, 10, 10);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("CLEO'S PROFESSIONAL PILOT LLC", W / 2, 11, { align: "center" });
      doc.setFontSize(10);
      doc.text("Driver Compliance Document", W / 2, 19, { align: "center" });
      doc.setFontSize(8);
      doc.text("Gary, Indiana  •  219-290-2986", W / 2, 25, { align: "center" });

      // Title
      doc.setTextColor(255, 215, 0);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("DRIVER ONBOARDING CERTIFICATE", W / 2, 42, { align: "center" });

      // Divider
      doc.setDrawColor(255, 215, 0);
      doc.setLineWidth(0.5);
      doc.line(20, 46, W - 20, 46);

      // Driver info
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
        ["Payment Status", "PAID — $150.00"],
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

      // Compliance note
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

      // QR code
      if (qrDataUrl) {
        doc.setTextColor(255, 215, 0);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("SCAN TO VERIFY COMPLIANCE", W / 2, y, { align: "center" });
        y += 4;
        doc.addImage(qrDataUrl, "PNG", W / 2 - 25, y, 50, 50);
        y += 54;
        doc.setTextColor(160, 160, 160);
        doc.setFontSize(7);
        doc.setFont("helvetica", "normal");
        doc.text(verifyUrl, W / 2, y, { align: "center" });
      }

      // Footer
      doc.setFillColor(255, 215, 0);
      doc.rect(0, 285, W, 12, "F");
      doc.setTextColor(10, 10, 10);
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.text("Powered by Black Swan Labs  •  blackswanlabz.com", W / 2, 292, { align: "center" });

      doc.save(`cleo-pilot-compliance-${driver.fullName.replace(/\s+/g, "-").toLowerCase()}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
    } finally {
      setPdfGenerating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-10 h-10 text-primary animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading your confirmation...</p>
        </div>
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center space-y-4 max-w-sm">
          <CheckCircle className="w-12 h-12 text-primary mx-auto" />
          <h1 className="text-2xl font-bold text-foreground">Payment Received!</h1>
          <p className="text-muted-foreground">Your onboarding is being processed. You'll receive a confirmation shortly.</p>
          <Link href="/">
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90 w-full min-h-[48px]">
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (driver.paymentStatus !== "paid") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center space-y-4 max-w-sm">
          <Clock3 className="w-12 h-12 text-primary mx-auto" />
          <h1 className="text-2xl font-bold text-foreground">Confirming Your Payment</h1>
          <p className="text-muted-foreground">
            Stripe has returned you to Cleo's portal. Your payment is being verified securely and this page will update automatically.
          </p>
          <div className="bg-primary/10 border border-primary/30 rounded-xl px-4 py-3 text-sm text-primary">
            Do not submit another payment while confirmation is in progress.
          </div>
          <Link href="/">
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90 w-full min-h-[48px]">
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="border-b border-border/40 px-4 py-4">
        <div className="container flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-black">C</span>
          </div>
          <p className="font-bold text-foreground text-sm">Cleo's Professional Pilot</p>
        </div>
      </header>

      <main className="flex-1 container py-8 max-w-lg mx-auto">
        {/* Success banner */}
        <div className="bg-primary/10 border border-primary/30 rounded-xl p-6 text-center mb-8">
          <CheckCircle className="w-12 h-12 text-primary mx-auto mb-3" />
          <h1 className="text-2xl font-black text-foreground mb-1">Welcome to Cleo's Team!</h1>
          <p className="text-muted-foreground text-sm">
            Your onboarding is complete. Payment of <span className="text-primary font-bold">$150</span> confirmed.
          </p>
        </div>

        {/* QR Code */}
        <div className="bg-card border border-border/50 rounded-xl p-6 text-center mb-6">
          <div className="flex items-center justify-center gap-2 mb-4">
            <QrCode className="w-5 h-5 text-primary" />
            <h2 className="font-bold text-foreground">Your Compliance QR Code</h2>
          </div>
          {qrDataUrl ? (
            <div className="flex flex-col items-center gap-3">
              <img
                src={qrDataUrl}
                alt="Driver verification QR code"
                className="w-48 h-48 rounded-lg border border-border/30"
              />
              <p className="text-muted-foreground text-xs max-w-xs">
                Save this QR code. DOT officers and clients can scan it to verify your compliance status.
              </p>
              <a
                href={verifyUrl}
                className="text-primary text-xs underline break-all"
                target="_blank"
                rel="noreferrer"
              >
                {verifyUrl}
              </a>
            </div>
          ) : (
            <div className="w-48 h-48 bg-muted rounded-lg mx-auto flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
            </div>
          )}
        </div>

        {/* Driver summary */}
        <div className="bg-card border border-border/50 rounded-xl p-4 mb-6">
          <h3 className="font-semibold text-foreground text-sm mb-3">Driver Summary</h3>
          <div className="space-y-2 text-sm">
            {[
              ["Name", driver.fullName],
              ["Vehicle", `${driver.vehicleYear} ${driver.vehicleMake} ${driver.vehicleModel}`],
              ["Plate", driver.vehiclePlate],
              ["License", `${driver.licenseNumber} (${driver.licenseState})`],
              ["Pilot Certified", driver.pilotCertified ? "Yes" : "No"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between">
                <span className="text-muted-foreground">{label}</span>
                <span className="text-foreground font-medium">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <Button
            onClick={generatePDF}
            disabled={pdfGenerating || !qrDataUrl}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold min-h-[52px] rounded-xl"
          >
            {pdfGenerating ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating PDF...</>
            ) : (
              <><Download className="w-4 h-4 mr-2" /> Download Compliance PDF</>
            )}
          </Button>

          <Link href="/">
            <Button
              variant="outline"
              className="w-full border-border/50 text-foreground min-h-[48px] rounded-xl"
            >
              Return to Home
            </Button>
          </Link>
        </div>

        {/* Footer note */}
        <p className="text-muted-foreground/60 text-xs text-center mt-8">
          Questions? Call Cleo:{" "}
          <a href="tel:2192902986" className="text-primary hover:underline">
            <Phone className="w-3 h-3 inline mr-0.5" />219-290-2986
          </a>
        </p>
      </main>
    </div>
  );
}
