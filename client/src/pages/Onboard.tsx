import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Mic,
  MicOff,
  ChevronRight,
  ChevronLeft,
  CheckCircle,
  AlertCircle,
  Upload,
  Loader2,
  RotateCcw,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

interface FormData {
  fullName: string;
  phone: string;
  email: string;
  licenseNumber: string;
  licenseState: string;
  licenseExpiry: string;
  vehicleType: string;
  vehiclePlate: string;
  vehicleYear: string;
  vehicleMake: string;
  vehicleModel: string;
  insuranceExpiry: string;
  pilotCertified: boolean;
  bipaConsent: boolean;
  licensePhoto: File | null;
  insuranceCard: File | null;
  vehiclePhoto: File | null;
}

const INITIAL_FORM: FormData = {
  fullName: "",
  phone: "",
  email: "",
  licenseNumber: "",
  licenseState: "",
  licenseExpiry: "",
  vehicleType: "",
  vehiclePlate: "",
  vehicleYear: "",
  vehicleMake: "",
  vehicleModel: "",
  insuranceExpiry: "",
  pilotCertified: false,
  bipaConsent: false,
  licensePhoto: null,
  insuranceCard: null,
  vehiclePhoto: null,
};

// ─── Speech helpers ───────────────────────────────────────────────────────────

function speak(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (!window.speechSynthesis) { resolve(); return; }
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 0.95;
    utt.pitch = 1;
    utt.volume = 1;
    utt.onend = () => resolve();
    utt.onerror = () => resolve();
    window.speechSynthesis.speak(utt);
  });
}

// ─── Step definitions ─────────────────────────────────────────────────────────

interface Step {
  id: number;
  title: string;
  prompt: string;
  field: keyof FormData | null;
  type?: "text" | "date" | "boolean" | "review" | "upload" | "bipa";
  placeholder?: string;
}

const STEPS: Step[] = [
  {
    id: 1,
    title: "Welcome",
    prompt:
      "Welcome to Cleo's Professional Pilot driver onboarding. I'll guide you through each step. Let's begin.",
    field: null,
    type: "text",
  },
  {
    id: 2,
    title: "Full Name",
    prompt: "Please state your full legal name.",
    field: "fullName",
    type: "text",
    placeholder: "e.g. John Michael Smith",
  },
  {
    id: 3,
    title: "Phone Number",
    prompt: "Please state your 10-digit phone number.",
    field: "phone",
    type: "text",
    placeholder: "e.g. 2195551234",
  },
  {
    id: 4,
    title: "Email Address",
    prompt: "Please state your email address.",
    field: "email",
    type: "text",
    placeholder: "e.g. john@email.com",
  },
  {
    id: 5,
    title: "License Number",
    prompt: "Please state your driver license number.",
    field: "licenseNumber",
    type: "text",
    placeholder: "e.g. D123456789",
  },
  {
    id: 6,
    title: "License State",
    prompt: "Which state issued your license?",
    field: "licenseState",
    type: "text",
    placeholder: "e.g. Indiana",
  },
  {
    id: 7,
    title: "License Expiry",
    prompt: "What is your license expiration date? State month, day, and year.",
    field: "licenseExpiry",
    type: "date",
    placeholder: "YYYY-MM-DD",
  },
  {
    id: 8,
    title: "Vehicle Type",
    prompt:
      "What type of pilot vehicle do you drive? For example: pickup truck, SUV, or car.",
    field: "vehicleType",
    type: "text",
    placeholder: "e.g. Pickup Truck",
  },
  {
    id: 9,
    title: "Vehicle Plate",
    prompt: "What is your vehicle's license plate number?",
    field: "vehiclePlate",
    type: "text",
    placeholder: "e.g. ABC1234",
  },
  {
    id: 10,
    title: "Vehicle Details",
    prompt: "What is the year, make, and model of your vehicle?",
    field: "vehicleYear",
    type: "text",
    placeholder: "e.g. 2020 Ford F-150",
  },
  {
    id: 11,
    title: "Insurance Expiry",
    prompt:
      "When does your vehicle insurance expire? State month, day, and year.",
    field: "insuranceExpiry",
    type: "date",
    placeholder: "YYYY-MM-DD",
  },
  {
    id: 12,
    title: "Pilot Certification",
    prompt: "Are you currently certified as a pilot car operator? Say yes or no.",
    field: "pilotCertified",
    type: "boolean",
    placeholder: "yes or no",
  },
  {
    id: 13,
    title: "BIPA Consent",
    prompt:
      "Before we continue, I need your consent. This application uses voice recognition technology. Your voice data is used only to complete this form and is not stored permanently. Do you consent to this use? Say I agree to continue.",
    field: "bipaConsent",
    type: "bipa",
  },
  {
    id: 14,
    title: "Review",
    prompt:
      "Please review your information on screen. Say confirm to submit or corrections to start over.",
    field: null,
    type: "review",
  },
  {
    id: 15,
    title: "Documents",
    prompt:
      "Please upload your required documents: driver license photo, insurance card, and vehicle photo.",
    field: null,
    type: "upload",
  },
];

// ─── Waveform ───────────────────────────────────────────────────────────────

// Heights cycle through different patterns to look organic
const BAR_HEIGHTS = [
  [0.3, 0.7, 1.0, 0.6, 0.9, 0.4, 0.8, 0.5, 0.7, 0.3, 0.6, 0.9],
  [0.6, 0.4, 0.8, 1.0, 0.5, 0.9, 0.3, 0.7, 0.4, 0.8, 0.5, 0.6],
  [0.9, 0.5, 0.3, 0.8, 0.6, 0.4, 1.0, 0.5, 0.9, 0.3, 0.7, 0.8],
];

function Waveform({ active }: { active: boolean }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % BAR_HEIGHTS.length), 120);
    return () => clearInterval(id);
  }, [active]);

  return (
    <div
      className="flex items-end justify-center gap-0.5 overflow-hidden transition-all"
      style={{ height: 36, width: 80, opacity: active ? 1 : 0 }}
    >
      {BAR_HEIGHTS[frame].map((h, i) => (
        <div
          key={i}
          className="rounded-full bg-primary"
          style={{
            width: 4,
            height: `${Math.round(h * 32)}px`,
            transition: "height 0.12s ease",
            opacity: 0.7 + h * 0.3,
          }}
        />
      ))}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Onboard() {
  const [, navigate] = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [manualInput, setManualInput] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const recognitionRef = useRef<any>(null);
  const step = STEPS[currentStep];

  const createDriver = trpc.driver.create.useMutation();
  const createCheckout = trpc.driver.createCheckout.useMutation();

  // Check speech support
  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) setSpeechSupported(false);
  }, []);

  // Speak step prompt when step changes
  useEffect(() => {
    if (!step) return;
    setTranscript("");
    setManualInput("");
    setConfirming(false);
    setIsSpeaking(true);
    speak(step.prompt).then(() => {
      setIsSpeaking(false);
      // Auto-start listening for input steps
      if (step.field !== null && step.type !== "upload" && speechSupported) {
        setTimeout(() => startListening(), 400);
      }
    });
    return () => { window.speechSynthesis?.cancel(); };
  }, [currentStep]);

  const startListening = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    if (recognitionRef.current) recognitionRef.current.stop();

    const recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognition.onresult = (e: any) => {
      const result = Array.from(e.results as any[])
        .map((r: any) => r[0].transcript)
        .join(" ");
      setTranscript(result);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  // Parse voice input into field value
  const parseVoiceInput = (raw: string, step: Step): string | boolean => {
    const t = raw.trim().toLowerCase();
    if (step.type === "boolean") {
      return t.includes("yes") || t.includes("certified") || t.includes("yeah");
    }
    if (step.type === "bipa") {
      return t.includes("agree") || t.includes("yes") || t.includes("consent");
    }
    if (step.type === "date") {
      // Try to parse spoken date
      const months: Record<string, string> = {
        january: "01", february: "02", march: "03", april: "04",
        may: "05", june: "06", july: "07", august: "08",
        september: "09", october: "10", november: "11", december: "12",
        jan: "01", feb: "02", mar: "03", apr: "04",
        jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
      };
      let year = "", month = "", day = "";
      const yearMatch = t.match(/\b(20\d{2})\b/);
      if (yearMatch) year = yearMatch[1];
      for (const [name, num] of Object.entries(months)) {
        if (t.includes(name)) { month = num; break; }
      }
      const dayMatch = t.match(/\b(\d{1,2})(st|nd|rd|th)?\b/);
      if (dayMatch) day = dayMatch[1].padStart(2, "0");
      if (year && month && day) return `${year}-${month}-${day}`;
      return raw.trim();
    }
    // Vehicle details step: parse year make model
    if (step.id === 10) {
      return raw.trim();
    }
    return raw.trim();
  };

  const applyInput = (raw: string) => {
    if (!step.field) return;
    const value = parseVoiceInput(raw, step);
    if (step.id === 10) {
      // Parse "2020 Ford F-150" into year/make/model
      const parts = raw.trim().split(/\s+/);
      const year = parts[0] || "";
      const make = parts[1] || "";
      const model = parts.slice(2).join(" ") || "";
      setForm((f) => ({ ...f, vehicleYear: year, vehicleMake: make, vehicleModel: model }));
    } else {
      setForm((f) => ({ ...f, [step.field!]: value }));
    }
  };

  const handleConfirm = () => {
    const input = transcript || manualInput;
    if (!input && step.field !== null && step.type !== "bipa" && step.type !== "boolean") {
      toast.error("Please provide an answer first.");
      return;
    }
    if (step.type === "bipa") {
      const agreed = transcript
        ? (transcript.toLowerCase().includes("agree") || transcript.toLowerCase().includes("yes"))
        : manualInput.toLowerCase().includes("agree") || manualInput.toLowerCase().includes("yes");
      if (!agreed) {
        toast.error("You must say 'I agree' to continue. A text form alternative is available below.");
        return;
      }
      setForm((f) => ({ ...f, bipaConsent: true }));
    } else if (step.field) {
      applyInput(input);
    }
    advanceStep();
  };

  const advanceStep = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep((s) => s + 1);
    }
  };

  const goBack = () => {
    if (currentStep > 0) setCurrentStep((s) => s - 1);
  };

  const handleFileUpload = (field: "licensePhoto" | "insuranceCard" | "vehiclePhoto", file: File) => {
    setForm((f) => ({ ...f, [field]: file }));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Upload documents
      const uploadFile = async (file: File, name: string) => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("name", name);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = await res.json();
        return data.url as string;
      };

      const documentUrls: Record<string, string> = {};
      if (form.licensePhoto) documentUrls.licensePhoto = await uploadFile(form.licensePhoto, "license");
      if (form.insuranceCard) documentUrls.insuranceCard = await uploadFile(form.insuranceCard, "insurance");
      if (form.vehiclePhoto) documentUrls.vehiclePhoto = await uploadFile(form.vehiclePhoto, "vehicle");

      const driver = await createDriver.mutateAsync({
        fullName: form.fullName,
        phone: form.phone,
        email: form.email,
        licenseNumber: form.licenseNumber,
        licenseState: form.licenseState,
        licenseExpiry: form.licenseExpiry,
        vehicleType: form.vehicleType,
        vehiclePlate: form.vehiclePlate,
        vehicleYear: form.vehicleYear,
        vehicleMake: form.vehicleMake,
        vehicleModel: form.vehicleModel,
        insuranceExpiry: form.insuranceExpiry,
        pilotCertified: form.pilotCertified,
        bipaConsent: form.bipaConsent,
        documentUrls,
      });

      const checkout = await createCheckout.mutateAsync({ driverId: driver.id, email: form.email, name: form.fullName });
      window.location.href = checkout.url;
    } catch (err: any) {
      toast.error(err.message || "Submission failed. Please try again.");
      setIsSubmitting(false);
    }
  };

  const progress = ((currentStep + 1) / STEPS.length) * 100;

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="border-b border-border/40 px-4 py-3 flex items-center justify-between">
        <button onClick={goBack} className="text-muted-foreground hover:text-primary transition-colors p-1">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center">
          <p className="text-xs text-muted-foreground font-medium">
            Step {currentStep + 1} of {STEPS.length}
          </p>
          <p className="text-sm font-semibold text-foreground">{step?.title}</p>
        </div>
        <div className="w-7" />
      </header>

      {/* Progress bar */}
      <div className="h-1 bg-border/30">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Main content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 max-w-lg mx-auto w-full">

        {/* Step 1: Welcome */}
        {step?.id === 1 && (
          <div className="text-center space-y-6">
            <div className="w-20 h-20 rounded-full border-2 border-primary gold-glow flex items-center justify-center mx-auto">
              <span className="text-primary font-black text-3xl">C</span>
            </div>
            <h2 className="text-2xl font-bold text-foreground">Welcome!</h2>
            <p className="text-muted-foreground leading-relaxed">
              I'll guide you through your driver onboarding step by step using voice. You can also type your answers if you prefer.
            </p>
            {isSpeaking && (
              <div className="flex items-center justify-center gap-2 text-primary text-sm">
                <Waveform active={true} />
              </div>
            )}
            <Button
              onClick={advanceStep}
              className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold px-8 py-4 rounded-xl min-h-[52px] w-full"
            >
              Let's Begin <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        )}

        {/* Review step */}
        {step?.type === "review" && (
          <div className="w-full space-y-4">
            <h2 className="text-xl font-bold text-foreground text-center mb-2">Review Your Information</h2>
            <div className="bg-card border border-border/50 rounded-xl p-4 space-y-3 text-sm">
              {[
                ["Full Name", form.fullName],
                ["Phone", form.phone],
                ["Email", form.email],
                ["License #", form.licenseNumber],
                ["License State", form.licenseState],
                ["License Expiry", form.licenseExpiry],
                ["Vehicle Type", form.vehicleType],
                ["Plate", form.vehiclePlate],
                ["Vehicle", `${form.vehicleYear} ${form.vehicleMake} ${form.vehicleModel}`],
                ["Insurance Expiry", form.insuranceExpiry],
                ["Pilot Certified", form.pilotCertified ? "Yes" : "No"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between items-start gap-2">
                  <span className="text-muted-foreground flex-shrink-0">{label}</span>
                  <span className="text-foreground font-medium text-right">{value || "—"}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setCurrentStep(0)}
                className="flex-1 border-border/50 text-foreground min-h-[48px]"
              >
                <RotateCcw className="w-4 h-4 mr-1" /> Start Over
              </Button>
              <Button
                onClick={advanceStep}
                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 font-bold min-h-[48px]"
              >
                Confirm <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Upload step */}
        {step?.type === "upload" && (
          <div className="w-full space-y-4">
            <h2 className="text-xl font-bold text-foreground text-center mb-2">Upload Documents</h2>
            <p className="text-muted-foreground text-sm text-center mb-4">All three documents are required.</p>
            {(
              [
                { key: "licensePhoto" as const, label: "Driver License Photo", icon: "🪪" },
                { key: "insuranceCard" as const, label: "Vehicle Insurance Card", icon: "📋" },
                { key: "vehiclePhoto" as const, label: "Vehicle Photo", icon: "🚗" },
              ] as const
            ).map(({ key, label, icon }) => (
              <label
                key={key}
                className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  form[key]
                    ? "border-primary bg-primary/5"
                    : "border-border/50 hover:border-primary/40"
                }`}
              >
                <span className="text-2xl">{icon}</span>
                <div className="flex-1">
                  <p className="font-medium text-foreground text-sm">{label}</p>
                  <p className="text-muted-foreground text-xs">
                    {form[key] ? `✓ ${(form[key] as File).name}` : "Tap to upload"}
                  </p>
                </div>
                {form[key] ? (
                  <CheckCircle className="w-5 h-5 text-primary" />
                ) : (
                  <Upload className="w-5 h-5 text-muted-foreground" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(key, file);
                  }}
                />
              </label>
            ))}
            <Button
              onClick={handleSubmit}
              disabled={!form.licensePhoto || !form.insuranceCard || !form.vehiclePhoto || isSubmitting}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold py-4 rounded-xl min-h-[52px] mt-4"
            >
              {isSubmitting ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
              ) : (
                <>Proceed to Payment — $150 <ChevronRight className="w-4 h-4 ml-1" /></>
              )}
            </Button>
          </div>
        )}

        {/* BIPA Consent step */}
        {step?.type === "bipa" && (
          <div className="w-full space-y-5">
            <div className="bg-primary/10 border border-primary/30 rounded-xl p-4">
              <p className="text-foreground text-sm leading-relaxed">{step.prompt}</p>
            </div>
            <VoiceInputField
              step={step}
              isListening={isListening}
              isSpeaking={isSpeaking}
              transcript={transcript}
              manualInput={manualInput}
              setManualInput={setManualInput}
              speechSupported={speechSupported}
              onStartListening={startListening}
              onStopListening={stopListening}
            />
            <Button
              onClick={handleConfirm}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold py-4 rounded-xl min-h-[52px]"
            >
              I Agree — Continue <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
            <p className="text-muted-foreground text-xs text-center">
              You must say or type "I agree" to continue.
            </p>
          </div>
        )}

        {/* Regular input steps */}
        {step?.field !== null && step?.type !== "bipa" && step?.type !== "review" && step?.type !== "upload" && (
          <div className="w-full space-y-5">
            {/* Question */}
            <div className="text-center space-y-2">
              <h2 className="text-xl font-bold text-foreground">{step.title}</h2>
              <p className="text-muted-foreground text-sm leading-relaxed">{step.prompt}</p>
            </div>

            <VoiceInputField
              step={step}
              isListening={isListening}
              isSpeaking={isSpeaking}
              transcript={transcript}
              manualInput={manualInput}
              setManualInput={setManualInput}
              speechSupported={speechSupported}
              onStartListening={startListening}
              onStopListening={stopListening}
            />

            {/* Confirm button */}
            <Button
              onClick={handleConfirm}
              disabled={!transcript && !manualInput}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold py-4 rounded-xl min-h-[52px]"
            >
              Confirm & Continue <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}

// ─── Voice Input Field Component ─────────────────────────────────────────────

interface VoiceInputFieldProps {
  step: Step;
  isListening: boolean;
  isSpeaking: boolean;
  transcript: string;
  manualInput: string;
  setManualInput: (v: string) => void;
  speechSupported: boolean;
  onStartListening: () => void;
  onStopListening: () => void;
}

function VoiceInputField({
  step,
  isListening,
  isSpeaking,
  transcript,
  manualInput,
  setManualInput,
  speechSupported,
  onStartListening,
  onStopListening,
}: VoiceInputFieldProps) {
  const displayValue = transcript || manualInput;

  return (
    <div className="space-y-4">
      {/* Mic button */}
      {speechSupported && (
        <div className="flex flex-col items-center gap-3">
          <button
            onClick={isListening ? onStopListening : onStartListening}
            disabled={isSpeaking}
            className={`w-20 h-20 rounded-full border-2 flex items-center justify-center transition-all ${
              isListening
                ? "border-primary bg-primary/20 scale-110"
                : "border-border/50 hover:border-primary/50 bg-card"
            } ${isSpeaking ? "opacity-50 cursor-not-allowed" : ""}`}
            style={isListening ? { animation: "goldPulse 1.5s ease-in-out infinite" } : {}}
          >
            {isListening ? (
              <Mic className="w-8 h-8 text-primary" />
            ) : (
              <MicOff className="w-8 h-8 text-muted-foreground" />
            )}
          </button>
          <Waveform active={isListening} />
          <p className="text-xs text-muted-foreground">
            {isSpeaking ? "Listening to question..." : isListening ? "Listening..." : "Tap mic to speak"}
          </p>
        </div>
      )}

      {/* Transcript display */}
      {transcript && (
        <div className="bg-primary/10 border border-primary/30 rounded-xl p-4">
          <p className="text-xs text-muted-foreground mb-1">Heard:</p>
          <p className="text-foreground font-medium">{transcript}</p>
        </div>
      )}

      {/* Manual input fallback */}
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">
          {speechSupported ? "Or type your answer:" : "Type your answer:"}
        </p>
        <Input
          value={manualInput}
          onChange={(e) => setManualInput(e.target.value)}
          placeholder={step.placeholder}
          type={step.type === "date" ? "date" : "text"}
          className="bg-input border-border/50 text-foreground placeholder:text-muted-foreground min-h-[48px] text-base focus:border-primary"
        />
      </div>

      {/* Current value indicator */}
      {displayValue && (
        <div className="flex items-center gap-2 text-xs text-primary">
          <CheckCircle className="w-3.5 h-3.5" />
          <span>Answer recorded</span>
        </div>
      )}
    </div>
  );
}
