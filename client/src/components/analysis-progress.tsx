import { useEffect, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { Database, TrendingUp, CheckCircle2, Loader2, Globe, MapPin, Sparkles } from "lucide-react";

interface AnalysisProgressProps {
  analysisId: number;
  onComplete: () => void;
}

const stages = [
  { key: "pending", label: "Initializing", icon: Loader2, progress: 5 },
  { key: "extracting_data", label: "Reading your data", icon: Database, progress: 15 },
  { key: "researching_market", label: "Researching market & competitors", icon: Globe, progress: 40 },
  { key: "researching_local", label: "Finding nearby competitors", icon: MapPin, progress: 55 },
  { key: "analyzing_market", label: "Building your pricing report", icon: TrendingUp, progress: 80 },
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

    eventSource.onerror = () => { eventSource.close(); };
    return () => eventSource.close();
  }, [analysisId, onComplete]);

  const currentStageIndex = stages.findIndex((s) => s.key === currentStatus);
  const visibleStages = stages.filter(s => s.key !== "failed" && s.key !== "completed");

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 shadow-sm">
          <Sparkles className="w-6 h-6 text-primary animate-pulse" />
        </div>
        <h3 className="text-xl font-bold tracking-tight mb-1.5" data-testid="text-progress-title">
          Building your pricing report
        </h3>
        <p className="text-sm text-muted-foreground">
          Usually takes 30–90 seconds
        </p>
      </div>

      <div className="mb-8">
        <Progress value={progress} className="h-1.5 rounded-full" data-testid="progress-bar" />
        <div className="flex justify-between mt-1.5">
          <span className="text-[10px] text-muted-foreground">Analyzing</span>
          <span className="text-[10px] text-muted-foreground font-medium">{progress}%</span>
        </div>
      </div>

      <div className="space-y-1.5">
        {visibleStages.map((stage, i) => {
          const stageIdx = stages.findIndex(s => s.key === stage.key);
          const isActive = stage.key === currentStatus;
          const isDone = stageIdx < currentStageIndex && currentStatus !== "failed";
          const Icon = stage.icon;

          return (
            <div
              key={stage.key}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-500 ${
                isActive
                  ? "bg-primary/8 border border-primary/15 shadow-sm"
                  : isDone
                  ? "opacity-40"
                  : "opacity-20"
              }`}
              data-testid={`progress-stage-${stage.key}`}
            >
              <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                isDone ? "bg-chart-2/15" : isActive ? "bg-primary/15" : "bg-muted/60"
              }`}>
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-chart-2" />
                ) : isActive ? (
                  <Icon className="w-3.5 h-3.5 text-primary animate-spin" />
                ) : (
                  <div className="w-2 h-2 rounded-full bg-muted-foreground/30" />
                )}
              </div>
              <span className={`text-sm ${isActive ? "font-semibold text-foreground" : isDone ? "text-foreground/60" : "text-muted-foreground/50"}`}>
                {stage.label}
              </span>
              {isActive && (
                <span className="ml-auto text-[10px] font-semibold text-primary uppercase tracking-wider">Running</span>
              )}
              {isDone && (
                <span className="ml-auto text-[10px] font-semibold text-chart-2 uppercase tracking-wider">Done</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
