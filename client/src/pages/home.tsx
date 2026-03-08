import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AnalysisReport } from "@/components/analysis-report";
import { AnalysisProgress } from "@/components/analysis-progress";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import type { Analysis } from "@shared/schema";
import { AlertTriangle, ArrowRight, BarChart3, Globe, Lightbulb, MapPin, RefreshCw, TrendingUp, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function Home() {
  const [activeAnalysisId, setActiveAnalysisId] = useState<number | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const { data: analyses, refetch } = useQuery<Analysis[]>({
    queryKey: ["/api/analyses"],
  });

  const activeAnalysis = analyses?.find((a) => a.id === activeAnalysisId);

  const handleAnalysisCreated = (id: number) => {
    setActiveAnalysisId(id);
    setIsAnalyzing(true);
  };

  const handleAnalysisComplete = async () => {
    await refetch();
    setIsAnalyzing(false);
  };

  const handleSelectAnalysis = (id: number) => {
    setActiveAnalysisId(id);
    setIsAnalyzing(false);
  };

  const retryMutation = useMutation({
    mutationFn: (id: number) => apiRequest("POST", `/api/analyses/${id}/retry`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
      setIsAnalyzing(true);
    },
  });

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <AppSidebar
        onAnalysisCreated={handleAnalysisCreated}
        analyses={analyses || []}
        activeId={activeAnalysisId}
        onSelect={handleSelectAnalysis}
      />

      <SidebarInset className="flex flex-col min-h-0">
        <header className="flex items-center gap-2 px-4 h-12 border-b bg-background/80 backdrop-blur-sm shrink-0 sticky top-0 z-10">
          <SidebarTrigger className="-ml-1" data-testid="button-sidebar-toggle" />
          <div className="h-4 w-px bg-border mx-1" />
          {activeAnalysis?.status === "completed" ? (
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-semibold truncate" data-testid="text-header-product">
                {activeAnalysis.productName || activeAnalysis.productInput}
              </span>
              {activeAnalysis.optimalPrice && (
                <span className="text-xs text-muted-foreground font-mono bg-muted px-1.5 py-0.5 rounded">
                  ${activeAnalysis.optimalPrice.toFixed(2)}
                </span>
              )}
            </div>
          ) : isAnalyzing ? (
            <span className="text-sm text-muted-foreground">Analyzing…</span>
          ) : (
            <span className="text-sm text-muted-foreground">AI Pricing Consultant</span>
          )}
        </header>

        <main className="flex-1 overflow-y-auto">
          {isAnalyzing && activeAnalysisId ? (
            <div className="flex items-center justify-center min-h-full p-6">
              <AnalysisProgress
                analysisId={activeAnalysisId}
                onComplete={handleAnalysisComplete}
              />
            </div>
          ) : activeAnalysis && activeAnalysis.status === "completed" ? (
            <div className="max-w-3xl mx-auto px-6 py-8">
              <AnalysisReport analysis={activeAnalysis} />
            </div>
          ) : activeAnalysis && activeAnalysis.status === "failed" ? (
            <FailedState
              analysis={activeAnalysis}
              onRetry={() => retryMutation.mutate(activeAnalysis.id)}
              isRetrying={retryMutation.isPending}
              onReset={() => setActiveAnalysisId(null)}
            />
          ) : (
            <EmptyState />
          )}
        </main>
      </SidebarInset>
    </div>
  );
}

function FailedState({ analysis, onRetry, isRetrying, onReset }: {
  analysis: Analysis;
  onRetry: () => void;
  isRetrying: boolean;
  onReset: () => void;
}) {
  return (
    <div className="flex items-center justify-center min-h-full p-6">
      <div className="text-center max-w-sm">
        <div className="w-14 h-14 rounded-2xl bg-destructive/8 flex items-center justify-center mx-auto mb-4 border border-destructive/15">
          <AlertTriangle className="w-6 h-6 text-destructive" />
        </div>
        <h3 className="text-base font-bold mb-1.5">Analysis failed</h3>
        <p className="text-sm text-muted-foreground leading-relaxed mb-1">
          Something went wrong while analyzing <span className="font-medium text-foreground">{analysis.productInput}</span>.
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed mb-5">
          You can retry using the same inputs, or start over with a new product.
        </p>
        <div className="flex items-center justify-center gap-2">
          <Button size="sm" onClick={onRetry} disabled={isRetrying} className="gap-2" data-testid="button-retry-analysis">
            <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? "animate-spin" : ""}`} />
            {isRetrying ? "Retrying…" : "Retry analysis"}
          </Button>
          <Button variant="ghost" size="sm" onClick={onReset} data-testid="button-start-over">
            Start over
          </Button>
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center min-h-full px-8 py-12 text-center">

      {/* Illustration */}
      <div className="relative mb-8">
        <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/15 flex items-center justify-center shadow-sm mx-auto">
          <TrendingUp className="w-12 h-12 text-primary/70" />
        </div>
        {/* Floating accent dots */}
        <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-chart-2/20 border border-chart-2/30" />
        <div className="absolute -bottom-1 -left-3 w-3.5 h-3.5 rounded-full bg-primary/20 border border-primary/30" />
        <div className="absolute top-2 -left-4 w-2.5 h-2.5 rounded-full bg-chart-4/30" />
      </div>

      <h2 className="text-2xl font-bold tracking-tight mb-2.5" data-testid="text-empty-title">
        Find your perfect price
      </h2>
      <p className="text-muted-foreground text-sm max-w-xs mb-10 leading-relaxed" data-testid="text-empty-description">
        Kanos researches competitors, demand signals, and market positioning to give you a clear, data-backed price recommendation.
      </p>

      {/* How it works steps */}
      <div className="w-full max-w-lg mb-10">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-4">How it works</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <HowStep
            number="1"
            icon={<Globe className="w-4 h-4" />}
            title="Describe your product"
            description="Paste a URL or type a product name. For local businesses, add your location."
            color="primary"
          />
          <HowStep
            number="2"
            icon={<BarChart3 className="w-4 h-4" />}
            title="AI researches pricing"
            description="Kanos scans competitors, market trends, and demand signals in ~60 seconds."
            color="chart-3"
          />
          <HowStep
            number="3"
            icon={<Lightbulb className="w-4 h-4" />}
            title="Get your action plan"
            description="A clear price recommendation with profit simulation and plain-English next steps."
            color="chart-2"
          />
        </div>

        {/* Connector arrow between steps — desktop only */}
        <div className="hidden sm:flex items-center justify-center gap-0 mt-3">
          <div className="flex-1 h-px bg-border mx-6" />
        </div>
      </div>

      {/* What you get section */}
      <div className="w-full max-w-md">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">What's in every report</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { icon: <BarChart3 className="w-3.5 h-3.5 text-primary" />, label: "Competitor price table" },
            { icon: <TrendingUp className="w-3.5 h-3.5 text-chart-2" />, label: "Profit simulation chart" },
            { icon: <MapPin className="w-3.5 h-3.5 text-orange-500" />, label: "Nearby competitors" },
            { icon: <Lightbulb className="w-3.5 h-3.5 text-chart-4" />, label: "Key market insight" },
            { icon: <Zap className="w-3.5 h-3.5 text-chart-3" />, label: "Customer persona" },
            { icon: <ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />, label: "Action steps" },
          ].map((item, i) => (
            <div
              key={i}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border bg-card text-left"
              data-testid={`feature-item-${i}`}
            >
              <div className="w-6 h-6 rounded-md bg-muted flex items-center justify-center shrink-0">
                {item.icon}
              </div>
              <p className="text-xs font-medium text-foreground/80">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Arrow pointing left to form */}
      <div className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5 bg-muted/60 rounded-full px-3 py-1.5 border">
          <ArrowRight className="w-3 h-3 rotate-180" />
          <span>Fill in the form on the left to start</span>
        </div>
      </div>
    </div>
  );
}

function HowStep({
  number,
  icon,
  title,
  description,
  color,
}: {
  number: string;
  icon: ReactNode;
  title: string;
  description: string;
  color: "primary" | "chart-2" | "chart-3";
}) {
  const colorMap = {
    primary: {
      bg: "bg-primary/8 border-primary/15",
      iconBg: "bg-primary/12",
      iconColor: "text-primary",
      numBg: "bg-primary text-primary-foreground",
    },
    "chart-2": {
      bg: "bg-chart-2/5 border-chart-2/15",
      iconBg: "bg-chart-2/12",
      iconColor: "text-chart-2",
      numBg: "bg-chart-2 text-white",
    },
    "chart-3": {
      bg: "bg-chart-3/5 border-chart-3/15",
      iconBg: "bg-chart-3/12",
      iconColor: "text-chart-3",
      numBg: "bg-chart-3 text-white",
    },
  };
  const c = colorMap[color];

  return (
    <div className={`relative flex flex-col gap-3 p-4 rounded-xl border ${c.bg} text-left`}>
      <div className="flex items-start gap-3">
        <div className={`w-8 h-8 rounded-lg ${c.iconBg} flex items-center justify-center shrink-0`}>
          <span className={c.iconColor}>{icon}</span>
        </div>
        <div className={`w-5 h-5 rounded-full ${c.numBg} flex items-center justify-center text-[10px] font-bold shrink-0 ml-auto`}>
          {number}
        </div>
      </div>
      <div>
        <p className="text-xs font-bold text-foreground mb-1">{title}</p>
        <p className="text-[11px] text-muted-foreground leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
