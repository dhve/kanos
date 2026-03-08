import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnalysisForm } from "@/components/analysis-form";
import { AnalysisReport } from "@/components/analysis-report";
import { AnalysisHistory } from "@/components/analysis-history";
import { AnalysisProgress } from "@/components/analysis-progress";
import type { Analysis } from "@shared/schema";
import { TrendingUp, Zap } from "lucide-react";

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
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 h-16">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary">
                <TrendingUp className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-semibold tracking-tight" data-testid="text-app-title">PriceWise AI</h1>
                <p className="text-xs text-muted-foreground hidden sm:block">AI-Powered Pricing Consultant</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Zap className="w-3.5 h-3.5 text-chart-4" />
              <span className="hidden sm:inline">Powered by AI</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-6">
            <AnalysisForm onAnalysisCreated={handleAnalysisCreated} />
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
              <div className="flex flex-col items-center justify-center py-20">
                <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                  <span className="text-2xl text-destructive">!</span>
                </div>
                <h3 className="text-lg font-semibold mb-2">Analysis Failed</h3>
                <p className="text-muted-foreground text-sm text-center max-w-md">
                  Something went wrong during the analysis. Please try again with a different product or check your input.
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
    <div className="flex flex-col items-center justify-center py-20 lg:py-32">
      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-6">
        <TrendingUp className="w-10 h-10 text-muted-foreground" />
      </div>
      <h3 className="text-xl font-semibold mb-2" data-testid="text-empty-title">Your Pricing Consultant</h3>
      <p className="text-muted-foreground text-sm text-center max-w-md mb-2" data-testid="text-empty-description">
        Paste a product URL or name, optionally upload your internal data, and get an AI-powered pricing recommendation in minutes.
      </p>
      <p className="text-xs text-muted-foreground/70 text-center max-w-sm">
        The AI will automatically discover competitors, analyze market demand, and find your optimal price point.
      </p>
    </div>
  );
}
