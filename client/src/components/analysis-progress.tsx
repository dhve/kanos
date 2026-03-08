import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Database, TrendingUp, BarChart3, CheckCircle2, Loader2, Globe, MapPin } from "lucide-react";

interface AnalysisProgressProps {
  analysisId: number;
  onComplete: () => void;
}

const stages = [
  { key: "pending", label: "Initializing analysis", icon: Loader2, progress: 5 },
  { key: "extracting_data", label: "Reading your business data", icon: Database, progress: 15 },
  { key: "researching_market", label: "Researching market & competitors", icon: Globe, progress: 35 },
  { key: "researching_local", label: "Finding nearby competitors", icon: MapPin, progress: 50 },
  { key: "analyzing_market", label: "AI building your pricing report", icon: TrendingUp, progress: 75 },
  { key: "completed", label: "Report ready", icon: CheckCircle2, progress: 100 },
  { key: "failed", label: "Analysis failed", icon: Loader2, progress: 0 },
];

export function AnalysisProgress({ analysisId, onComplete }: AnalysisProgressProps) {
  const [currentStatus, setCurrentStatus] = useState("pending");
  const [progress, setProgress] = useState(5);

  useEffect(() => {
    const eventSource = new EventSource(`/api/analyses/${analysisId}/stream`);

    eventSource.onmessage = (event) => {
      const parsed = JSON.parse(event.data);
      if (parsed.type === "update" && parsed.data) {
        const status = parsed.data.status;
        setCurrentStatus(status);
        const stage = stages.find((s) => s.key === status);
        if (stage) setProgress(stage.progress);
      }
      if (parsed.type === "done") {
        eventSource.close();
        setTimeout(() => onComplete(), 600);
      }
    };

    eventSource.onerror = () => {
      eventSource.close();
    };

    return () => eventSource.close();
  }, [analysisId, onComplete]);

  const currentStageIndex = stages.findIndex((s) => s.key === currentStatus);
  const visibleStages = stages.slice(0, -1);

  return (
    <Card className="border-primary/20">
      <CardContent className="py-12 px-8">
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="w-7 h-7 text-primary animate-pulse" />
            </div>
            <h3 className="text-xl font-bold mb-1" data-testid="text-progress-title">
              Building your pricing report
            </h3>
            <p className="text-sm text-muted-foreground">
              Usually takes 30–60 seconds
            </p>
          </div>

          <Progress value={progress} className="h-1.5 mb-8 rounded-full" data-testid="progress-bar" />

          <div className="space-y-1">
            {visibleStages.map((stage, i) => {
              const isActive = stage.key === currentStatus;
              const isDone = i < currentStageIndex && currentStatus !== "failed";
              const isPending = !isActive && !isDone;
              const Icon = stage.icon;

              return (
                <div
                  key={stage.key}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                    isActive
                      ? "bg-primary/8 border border-primary/15"
                      : isDone
                      ? "opacity-50"
                      : "opacity-30"
                  }`}
                  data-testid={`progress-stage-${stage.key}`}
                >
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    isDone
                      ? "bg-chart-2/15"
                      : isActive
                      ? "bg-primary/15"
                      : "bg-muted"
                  }`}>
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-chart-2" />
                    ) : isActive ? (
                      <Icon className="w-3.5 h-3.5 text-primary animate-spin" />
                    ) : (
                      <div className="w-2 h-2 rounded-full bg-muted-foreground/40" />
                    )}
                  </div>
                  <span className={`text-sm ${isActive ? "font-semibold text-foreground" : isDone ? "text-foreground" : "text-muted-foreground"}`}>
                    {stage.label}
                  </span>
                  {isDone && (
                    <span className="ml-auto text-[10px] font-medium text-chart-2 uppercase tracking-wide">Done</span>
                  )}
                  {isActive && (
                    <span className="ml-auto text-[10px] font-medium text-primary uppercase tracking-wide">Running…</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
