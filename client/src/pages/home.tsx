import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnalysisReport } from "@/components/analysis-report";
import { AnalysisProgress } from "@/components/analysis-progress";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import type { Analysis } from "@shared/schema";
import { TrendingUp, Search, BarChart3, Lightbulb, AlertTriangle } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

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
                <span className="text-xs text-muted-foreground font-mono">
                  → ${activeAnalysis.optimalPrice.toFixed(2)}
                </span>
              )}
            </div>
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
            <div className="flex items-center justify-center min-h-full p-6">
              <div className="text-center max-w-sm">
                <div className="w-12 h-12 rounded-xl bg-destructive/10 flex items-center justify-center mx-auto mb-4">
                  <AlertTriangle className="w-5 h-5 text-destructive" />
                </div>
                <h3 className="text-base font-semibold mb-1.5">Analysis failed</h3>
                <p className="text-sm text-muted-foreground">
                  Something went wrong. Try again with a different product URL or name.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => setActiveAnalysisId(null)}
                >
                  Start over
                </Button>
              </div>
            </div>
          ) : (
            <EmptyState />
          )}
        </main>
      </SidebarInset>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center min-h-full px-8 py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 shadow-sm">
        <TrendingUp className="w-7 h-7 text-primary" />
      </div>
      <h2 className="text-2xl font-bold tracking-tight mb-2" data-testid="text-empty-title">
        Ready to find your best price?
      </h2>
      <p className="text-muted-foreground text-sm max-w-xs mb-10 leading-relaxed" data-testid="text-empty-description">
        Enter a product name, URL, or describe your local business in the panel on the left. Your full pricing report will appear here.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-lg">
        <FeatureCard
          icon={<Search className="w-4 h-4 text-primary" />}
          title="Real Competitor Prices"
          description="See exactly what others charge and where you stand"
        />
        <FeatureCard
          icon={<BarChart3 className="w-4 h-4 text-chart-2" />}
          title="Profit Simulation"
          description="See your profit at every price point before you decide"
        />
        <FeatureCard
          icon={<Lightbulb className="w-4 h-4 text-chart-4" />}
          title="Plain-English Action"
          description="A clear next step you can act on today"
        />
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center gap-2 p-4 rounded-xl border bg-card text-center shadow-sm">
      <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">{icon}</div>
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}
