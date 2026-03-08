import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  Search, Upload, X, FileText, Image, FileSpreadsheet, Loader2,
  Sparkles, Clock, Zap, Globe, MapPin, Store, ArrowLeft, ArrowRight,
  CheckCircle2, DollarSign, PackagePlus,
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface AnalysisFormProps {
  onAnalysisCreated: (id: number) => void;
}

type Mode = "once" | "monitor";
type Frequency = "daily" | "weekly" | "monthly";
type BusinessType = "online" | "in_person";

const TOTAL_STEPS = 3;

const stepMeta = [
  { label: "Business", short: "1" },
  { label: "Product", short: "2" },
  { label: "Settings", short: "3" },
];

export function AnalysisForm({ onAnalysisCreated }: AnalysisFormProps) {
  const [step, setStep] = useState(1);
  const [productInput, setProductInput] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<Mode>("once");
  const [frequency, setFrequency] = useState<Frequency>("weekly");
  const [businessType, setBusinessType] = useState<BusinessType>("online");
  const [businessLocation, setBusinessLocation] = useState("");
  const [currentPrice, setCurrentPrice] = useState("");
  const [isNewProduct, setIsNewProduct] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const canGoNext = () => {
    if (step === 2) {
      if (!productInput.trim()) return false;
      if (businessType === "in_person" && !businessLocation.trim()) return false;
      if (!isNewProduct && !currentPrice.trim()) return false;
      if (!isNewProduct && currentPrice.trim() && isNaN(parseFloat(currentPrice))) return false;
    }
    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...newFiles]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (name: string) => {
    const ext = name.split(".").pop()?.toLowerCase() || "";
    if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) return <Image className="w-3.5 h-3.5" />;
    if (["xlsx", "xls", "csv"].includes(ext)) return <FileSpreadsheet className="w-3.5 h-3.5" />;
    return <FileText className="w-3.5 h-3.5" />;
  };

  const handleSubmit = async () => {
    if (!productInput.trim()) {
      toast({ title: "Product required", description: "Enter a product URL or name", variant: "destructive" });
      return;
    }
    if (businessType === "in_person" && !businessLocation.trim()) {
      toast({ title: "Location required", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("productInput", productInput.trim());
      formData.append("businessType", businessType);
      if (businessType === "in_person" && businessLocation.trim()) {
        formData.append("businessLocation", businessLocation.trim());
      }
      if (isNewProduct) {
        formData.append("isNewProduct", "true");
      } else if (currentPrice.trim()) {
        formData.append("currentPrice", currentPrice.trim());
      }
      files.forEach((file) => formData.append("files", file));

      const res = await fetch("/api/analyses", { method: "POST", body: formData });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to start analysis");
      }
      const analysis = await res.json();
      onAnalysisCreated(analysis.id);

      if (mode === "monitor") {
        await apiRequest("POST", "/api/schedules", { productInput: productInput.trim(), frequency });
        queryClient.invalidateQueries({ queryKey: ["/api/schedules"] });
        toast({ title: "Monitor activated", description: `Will re-run ${frequency} automatically.` });
      } else {
        toast({ title: "Analysis started", description: "AI is building your pricing report…" });
      }

      setProductInput("");
      setFiles([]);
      setMode("once");
      setBusinessLocation("");
      setCurrentPrice("");
      setIsNewProduct(false);
      setStep(1);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Step indicator */}
      <div className="flex items-center gap-0">
        {stepMeta.map((s, i) => {
          const idx = i + 1;
          const isActive = step === idx;
          const isDone = step > idx;
          return (
            <div key={idx} className="flex items-center" style={{ flex: i < TOTAL_STEPS - 1 ? "1" : "none" }}>
              <button
                type="button"
                onClick={() => isDone && setStep(idx)}
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-all ${
                  isDone
                    ? "bg-chart-2 text-white cursor-pointer"
                    : isActive
                    ? "bg-primary text-primary-foreground ring-2 ring-primary/30"
                    : "bg-muted text-muted-foreground/50"
                }`}
                data-testid={`step-indicator-${idx}`}
              >
                {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx}
              </button>
              {i < TOTAL_STEPS - 1 && (
                <div className={`h-px flex-1 mx-1 transition-colors ${isDone ? "bg-chart-2/50" : "bg-border"}`} />
              )}
            </div>
          );
        })}
        <span className="ml-2 text-[10px] font-semibold text-muted-foreground shrink-0">{step}/{TOTAL_STEPS}</span>
      </div>

      {/* Step content */}
      <div className="min-h-[180px]">

        {/* Step 1: Business type */}
        {step === 1 && (
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-foreground leading-tight">What kind of business?</p>
              <p className="text-xs text-muted-foreground mt-0.5">This shapes how Kanos researches pricing</p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setBusinessType("online")}
                className={`w-full flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  businessType === "online"
                    ? "border-primary/50 bg-primary/6 ring-1 ring-primary/20 shadow-sm"
                    : "border-border bg-card hover:border-border/80 hover:bg-muted/30"
                }`}
                data-testid="button-type-online"
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${businessType === "online" ? "bg-primary/12" : "bg-muted"}`}>
                  <Globe className={`w-4 h-4 ${businessType === "online" ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <div>
                  <p className={`text-xs font-semibold leading-none ${businessType === "online" ? "text-foreground" : "text-muted-foreground"}`}>
                    Online / E-commerce
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                    Shopify, Amazon, Etsy, or any online product
                  </p>
                </div>
                {businessType === "online" && (
                  <CheckCircle2 className="w-4 h-4 text-primary ml-auto shrink-0 mt-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setBusinessType("in_person")}
                className={`w-full flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  businessType === "in_person"
                    ? "border-orange-500/50 bg-orange-500/6 ring-1 ring-orange-500/20 shadow-sm"
                    : "border-border bg-card hover:border-border/80 hover:bg-muted/30"
                }`}
                data-testid="button-type-inperson"
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${businessType === "in_person" ? "bg-orange-500/12" : "bg-muted"}`}>
                  <Store className={`w-4 h-4 ${businessType === "in_person" ? "text-orange-500" : "text-muted-foreground"}`} />
                </div>
                <div>
                  <p className={`text-xs font-semibold leading-none ${businessType === "in_person" ? "text-foreground" : "text-muted-foreground"}`}>
                    In-Person / Local
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                    Restaurant, salon, gym, or any local business
                  </p>
                </div>
                {businessType === "in_person" && (
                  <CheckCircle2 className="w-4 h-4 text-orange-500 ml-auto shrink-0 mt-0.5" />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Product / Location */}
        {step === 2 && (
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-foreground leading-tight">
                {businessType === "in_person" ? "What's your business?" : "What are you selling?"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {businessType === "in_person"
                  ? "Describe it and tell us where it is"
                  : "Paste a URL or describe the product"}
              </p>
            </div>

            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  data-testid="input-product"
                  autoFocus
                  placeholder={
                    businessType === "in_person"
                      ? "Coffee shop, Hair salon, Pizza place…"
                      : "Product name or paste a URL…"
                  }
                  value={productInput}
                  onChange={(e) => setProductInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                  className="pl-9 text-sm bg-card"
                  disabled={isSubmitting}
                />
              </div>

              {businessType === "in_person" && (
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-orange-500 pointer-events-none" />
                  <Input
                    data-testid="input-location"
                    placeholder="City, neighborhood (e.g. Brooklyn, NY)"
                    value={businessLocation}
                    onChange={(e) => setBusinessLocation(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                    className="pl-9 text-sm bg-card border-orange-500/25 focus-visible:ring-orange-500/30"
                    disabled={isSubmitting}
                  />
                </div>
              )}

              <p className="text-[10px] text-muted-foreground px-0.5">
                {businessType === "online"
                  ? "Examples: Nike Air Max · amazon.com/dp/B0... · Handmade soy candles"
                  : "Examples: Italian restaurant · Yoga studio · Nail salon"}
              </p>
            </div>

            <Separator className="my-1" />

            <div className="space-y-2">
              <p className="text-xs font-semibold text-foreground leading-tight">What's your current price?</p>

              {!isNewProduct && (
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                  <Input
                    data-testid="input-current-price"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 29.99"
                    value={currentPrice}
                    onChange={(e) => setCurrentPrice(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                    className="pl-9 text-sm bg-card"
                    disabled={isSubmitting}
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => { setIsNewProduct(!isNewProduct); if (!isNewProduct) setCurrentPrice(""); }}
                className={`w-full flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-all ${
                  isNewProduct
                    ? "border-chart-4/50 bg-chart-4/6 ring-1 ring-chart-4/20"
                    : "border-border bg-card hover:border-border/80 hover:bg-muted/30"
                }`}
                data-testid="button-new-product"
              >
                <PackagePlus className={`w-3.5 h-3.5 shrink-0 ${isNewProduct ? "text-chart-4" : "text-muted-foreground"}`} />
                <span className={`text-xs font-medium ${isNewProduct ? "text-foreground" : "text-muted-foreground"}`}>
                  New product — no current price yet
                </span>
                {isNewProduct && <CheckCircle2 className="w-3.5 h-3.5 text-chart-4 ml-auto shrink-0" />}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Mode + Upload */}
        {step === 3 && (
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-foreground leading-tight">How do you want to run it?</p>
              <p className="text-xs text-muted-foreground mt-0.5">One-time report or ongoing price monitoring</p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setMode("once")}
                className={`w-full flex items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                  mode === "once"
                    ? "border-primary/50 bg-primary/6 ring-1 ring-primary/20 shadow-sm"
                    : "border-border bg-card hover:border-border/80 hover:bg-muted/30"
                }`}
                data-testid="button-mode-once"
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${mode === "once" ? "bg-primary/12" : "bg-muted"}`}>
                  <Zap className={`w-3.5 h-3.5 ${mode === "once" ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-semibold leading-none ${mode === "once" ? "text-foreground" : "text-muted-foreground"}`}>Run once</p>
                  <p className="text-[10px] text-muted-foreground mt-1">Single report, ready in ~60 sec</p>
                </div>
                {mode === "once" && <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />}
              </button>

              <button
                type="button"
                onClick={() => { setMode("monitor"); setFiles([]); }}
                className={`w-full flex items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                  mode === "monitor"
                    ? "border-chart-2/50 bg-chart-2/6 ring-1 ring-chart-2/20 shadow-sm"
                    : "border-border bg-card hover:border-border/80 hover:bg-muted/30"
                }`}
                data-testid="button-mode-monitor"
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${mode === "monitor" ? "bg-chart-2/12" : "bg-muted"}`}>
                  <Clock className={`w-3.5 h-3.5 ${mode === "monitor" ? "text-chart-2" : "text-muted-foreground"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-semibold leading-none ${mode === "monitor" ? "text-foreground" : "text-muted-foreground"}`}>Monitor</p>
                  <p className="text-[10px] text-muted-foreground mt-1">Auto re-run daily / weekly / monthly</p>
                </div>
                {mode === "monitor" && <CheckCircle2 className="w-4 h-4 text-chart-2 shrink-0 mt-0.5" />}
              </button>
            </div>

            {mode === "monitor" && (
              <div className="rounded-xl border border-chart-2/20 bg-chart-2/4 p-3 space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-chart-2">Re-run frequency</p>
                <div className="flex gap-1.5">
                  {(["daily", "weekly", "monthly"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFrequency(f)}
                      className={`flex-1 text-xs font-semibold py-1.5 rounded-lg border transition-colors ${
                        frequency === f
                          ? "bg-chart-2 text-white border-chart-2 shadow-sm"
                          : "bg-card border-border text-muted-foreground hover:text-foreground"
                      }`}
                      data-testid={`button-freq-${f}`}
                    >
                      {f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === "once" && (
              <>
                <div
                  className="border border-dashed rounded-xl p-3.5 text-center cursor-pointer transition-all hover:border-primary/50 hover:bg-primary/4 group"
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="button-upload-area"
                >
                  <div className="w-7 h-7 rounded-lg bg-muted group-hover:bg-primary/10 flex items-center justify-center mx-auto mb-2 transition-colors">
                    <Upload className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                    Add your internal data
                  </p>
                  <p className="text-[10px] text-muted-foreground/60 mt-0.5">Excel · CSV · PDF · Images · optional</p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  accept=".xlsx,.xls,.csv,.pdf,.doc,.docx,.pptx,.ppt,.jpg,.jpeg,.png,.gif,.webp,.txt"
                  onChange={handleFileChange}
                  data-testid="input-file-upload"
                />

                {files.length > 0 && (
                  <div className="space-y-1">
                    {files.map((file, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 text-xs bg-muted/60 rounded-lg px-3 py-2"
                        data-testid={`file-item-${i}`}
                      >
                        <span className="text-muted-foreground">{getFileIcon(file.name)}</span>
                        <span className="flex-1 truncate font-medium">{file.name}</span>
                        <span className="text-muted-foreground/60 shrink-0">{(file.size / 1024).toFixed(0)}KB</span>
                        <button
                          type="button"
                          onClick={() => removeFile(i)}
                          className="text-muted-foreground hover:text-destructive transition-colors"
                          data-testid={`button-remove-file-${i}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex gap-2 pt-1">
        {step > 1 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setStep(s => s - 1)}
            disabled={isSubmitting}
            data-testid="button-step-back"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </Button>
        )}

        {step < TOTAL_STEPS ? (
          <Button
            type="button"
            size="sm"
            className="flex-1 gap-1.5 font-semibold"
            onClick={() => setStep(s => s + 1)}
            disabled={!canGoNext()}
            data-testid="button-step-next"
          >
            Continue
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            className="flex-1 gap-1.5 font-semibold"
            disabled={isSubmitting || !productInput.trim()}
            onClick={handleSubmit}
            data-testid="button-analyze"
          >
            {isSubmitting ? (
              <><Loader2 className="w-3.5 h-3.5 animate-spin" />Starting…</>
            ) : mode === "monitor" ? (
              <><Clock className="w-3.5 h-3.5" />Start Monitoring</>
            ) : (
              <><Sparkles className="w-3.5 h-3.5" />Run AI Analysis</>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
