import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Search, Upload, X, FileText, Image, FileSpreadsheet, Loader2, Sparkles, Clock, Zap, Globe, MapPin, Store } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface AnalysisFormProps {
  onAnalysisCreated: (id: number) => void;
}

type Mode = "once" | "monitor";
type Frequency = "daily" | "weekly" | "monthly";
type BusinessType = "online" | "in_person";

export function AnalysisForm({ onAnalysisCreated }: AnalysisFormProps) {
  const [productInput, setProductInput] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<Mode>("once");
  const [frequency, setFrequency] = useState<Frequency>("weekly");
  const [businessType, setBusinessType] = useState<BusinessType>("online");
  const [businessLocation, setBusinessLocation] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productInput.trim()) {
      toast({ title: "Product required", description: "Enter a product URL or name", variant: "destructive" });
      return;
    }
    if (businessType === "in_person" && !businessLocation.trim()) {
      toast({ title: "Location required", description: "Enter your business location for local analysis", variant: "destructive" });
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
        toast({ title: "Monitor activated", description: `Running first analysis now. Will re-run ${frequency} automatically.` });
      } else {
        toast({ title: "Analysis started", description: "AI is researching the web and building your report…" });
      }

      setProductInput("");
      setFiles([]);
      setMode("once");
      setBusinessLocation("");
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const placeholderText = businessType === "in_person"
    ? "Coffee shop, Hair salon, Pizza restaurant…"
    : "Product name or paste a URL…";

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="space-y-1.5">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-0.5">Business type</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setBusinessType("online")}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors ${
              businessType === "online"
                ? "border-primary/40 bg-primary/8 ring-1 ring-primary/20"
                : "border-border bg-card hover-elevate"
            }`}
            data-testid="button-type-online"
          >
            <Globe className={`w-3.5 h-3.5 shrink-0 ${businessType === "online" ? "text-primary" : "text-muted-foreground"}`} />
            <div>
              <p className={`text-xs font-semibold leading-none ${businessType === "online" ? "text-foreground" : "text-muted-foreground"}`}>Online</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-none">E-commerce</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setBusinessType("in_person")}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors ${
              businessType === "in_person"
                ? "border-orange-500/40 bg-orange-500/8 ring-1 ring-orange-500/20"
                : "border-border bg-card hover-elevate"
            }`}
            data-testid="button-type-inperson"
          >
            <Store className={`w-3.5 h-3.5 shrink-0 ${businessType === "in_person" ? "text-orange-500" : "text-muted-foreground"}`} />
            <div>
              <p className={`text-xs font-semibold leading-none ${businessType === "in_person" ? "text-foreground" : "text-muted-foreground"}`}>In-Person</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-none">Local / Physical</p>
            </div>
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-0.5">
          {businessType === "in_person" ? "Your business" : "Product or URL"}
        </p>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          <Input
            data-testid="input-product"
            placeholder={placeholderText}
            value={productInput}
            onChange={(e) => setProductInput(e.target.value)}
            className="pl-9 text-sm bg-card"
            disabled={isSubmitting}
          />
        </div>

        {businessType === "in_person" && (
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-orange-500 pointer-events-none" />
            <Input
              data-testid="input-location"
              placeholder="City or neighborhood (e.g. Brooklyn, NY)"
              value={businessLocation}
              onChange={(e) => setBusinessLocation(e.target.value)}
              className="pl-9 text-sm bg-card border-orange-500/25 focus-visible:ring-orange-500/30"
              disabled={isSubmitting}
            />
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-0.5">Mode</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode("once")}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors ${
              mode === "once"
                ? "border-primary/40 bg-primary/8 ring-1 ring-primary/20"
                : "border-border bg-card hover-elevate"
            }`}
            data-testid="button-mode-once"
          >
            <Zap className={`w-3.5 h-3.5 shrink-0 ${mode === "once" ? "text-primary" : "text-muted-foreground"}`} />
            <div>
              <p className={`text-xs font-semibold leading-none ${mode === "once" ? "text-foreground" : "text-muted-foreground"}`}>Run once</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-none">Single report</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => { setMode("monitor"); setFiles([]); }}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors ${
              mode === "monitor"
                ? "border-chart-2/40 bg-chart-2/8 ring-1 ring-chart-2/20"
                : "border-border bg-card hover-elevate"
            }`}
            data-testid="button-mode-monitor"
          >
            <Clock className={`w-3.5 h-3.5 shrink-0 ${mode === "monitor" ? "text-chart-2" : "text-muted-foreground"}`} />
            <div>
              <p className={`text-xs font-semibold leading-none ${mode === "monitor" ? "text-foreground" : "text-muted-foreground"}`}>Monitor</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-none">Auto re-run</p>
            </div>
          </button>
        </div>
      </div>

      {mode === "monitor" && (
        <div className="rounded-lg border border-chart-2/20 bg-chart-2/5 p-3 space-y-2">
          <p className="text-[11px] font-semibold text-foreground">Re-analyze frequency</p>
          <div className="flex gap-1.5">
            {(["daily", "weekly", "monthly"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFrequency(f)}
                className={`flex-1 text-xs font-medium py-1.5 rounded-md border transition-colors ${
                  frequency === f
                    ? "bg-chart-2 text-white border-chart-2"
                    : "bg-card border-border text-muted-foreground hover-elevate"
                }`}
                data-testid={`button-freq-${f}`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground">
            Kanos will automatically re-run this {frequency} and update pricing data.
          </p>
        </div>
      )}

      {mode === "once" && (
        <div>
          <div
            className="border border-dashed rounded-lg p-3.5 text-center cursor-pointer transition-colors hover:border-primary/40 hover:bg-primary/5 group"
            onClick={() => fileInputRef.current?.click()}
            data-testid="button-upload-area"
          >
            <Upload className="w-3.5 h-3.5 mx-auto mb-1 text-muted-foreground group-hover:text-primary transition-colors" />
            <p className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
              Upload internal data <span className="font-normal opacity-60">(optional)</span>
            </p>
            <p className="text-[10px] text-muted-foreground/50 mt-0.5">Excel · CSV · PDF · Images</p>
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
        </div>
      )}

      {files.length > 0 && mode === "once" && (
        <div className="space-y-1">
          {files.map((file, i) => (
            <div
              key={i}
              className="flex items-center gap-2 text-xs bg-muted/60 rounded-md px-3 py-2"
              data-testid={`file-item-${i}`}
            >
              <span className="text-muted-foreground">{getFileIcon(file.name)}</span>
              <span className="flex-1 truncate font-medium">{file.name}</span>
              <span className="text-muted-foreground shrink-0">{(file.size / 1024).toFixed(0)} KB</span>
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

      <Button
        type="submit"
        className="w-full font-semibold"
        disabled={isSubmitting || !productInput.trim()}
        data-testid="button-analyze"
      >
        {isSubmitting ? (
          <><Loader2 className="w-4 h-4 animate-spin" />Starting…</>
        ) : mode === "monitor" ? (
          <><Clock className="w-4 h-4" />Start Monitoring</>
        ) : (
          <><Sparkles className="w-4 h-4" />Run AI Analysis</>
        )}
      </Button>
    </form>
  );
}
