import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnalysisForm } from "@/components/analysis-form";
import { AnalysisReport } from "@/components/analysis-report";
import { AnalysisHistory } from "@/components/analysis-history";
import { AnalysisProgress } from "@/components/analysis-progress";
import { ShopifyConnect } from "@/components/shopify-connect";
import type { Analysis } from "@shared/schema";
import { TrendingUp, Search, BarChart3, Lightbulb, AlertTriangle } from "lucide-react";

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

  const handleAnalysisComplete = () => {
    setIsAnalyzing(false);
    refetch();
  };

  const handleSelectAnalysis = (id: number) => {
    setActiveAnalysisId(id);
    setIsAnalyzing(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 h-14">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary">
                <TrendingUp className="w-4 h-4 text-primary-foreground" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-base font-bold tracking-tight" data-testid="text-app-title">PriceWise AI</span>
                <span className="text-xs text-muted-foreground hidden sm:inline">Pricing Consultant</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-muted px-3 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-chart-2 inline-block" />
              AI Online
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-5">
            <AnalysisForm onAnalysisCreated={handleAnalysisCreated} />
            <ShopifyConnect />
            <AnalysisHistory
              analyses={analyses || []}
              activeId={activeAnalysisId}
              onSelect={handleSelectAnalysis}
            />
          </div>

          <div className="lg:col-span-8">
            {isAnalyzing && activeAnalysisId ? (
              <AnalysisProgress
                analysisId={activeAnalysisId}
                onComplete={handleAnalysisComplete}
              />
            ) : activeAnalysis && activeAnalysis.status === "completed" ? (
              <AnalysisReport analysis={activeAnalysis} />
            ) : activeAnalysis && activeAnalysis.status === "failed" ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                  <AlertTriangle className="w-6 h-6 text-destructive" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Analysis Failed</h3>
                <p className="text-sm text-muted-foreground max-w-md">
                  Something went wrong. Please try again with a different product URL or name.
                </p>
              </div>
            ) : (
              <EmptyState />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 lg:py-24 text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
        <TrendingUp className="w-8 h-8 text-primary" />
      </div>
      <h3 className="text-2xl font-bold mb-2" data-testid="text-empty-title">Ready to find your best price?</h3>
      <p className="text-muted-foreground text-sm max-w-sm mb-10" data-testid="text-empty-description">
        Enter a product name or URL on the left. The AI will build you a complete pricing report in about a minute.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-xl">
        <FeatureBlurb
          icon={<Search className="w-4 h-4 text-primary" />}
          title="Competitor Prices"
          description="See what others charge and where you stand"
        />
        <FeatureBlurb
          icon={<BarChart3 className="w-4 h-4 text-chart-2" />}
          title="Profit Simulation"
          description="See what happens to profit at every price point"
        />
        <FeatureBlurb
          icon={<Lightbulb className="w-4 h-4 text-chart-4" />}
          title="Clear Next Step"
          description="A plain-English action you can act on today"
        />
      </div>
    </div>
  );
}

function FeatureBlurb({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 p-4 rounded-xl border bg-card text-center">
      <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
        {icon}
      </div>
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}
