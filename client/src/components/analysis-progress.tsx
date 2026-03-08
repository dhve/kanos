import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Search, Database, TrendingUp, BarChart3, CheckCircle2, Loader2 } from "lucide-react";

interface AnalysisProgressProps {
  analysisId: number;
  onComplete: () => void;
}

const stages = [
  { key: "pending", label: "Initializing", icon: Loader2, progress: 5 },
  { key: "extracting_data", label: "Extracting internal data", icon: Database, progress: 20 },
  { key: "discovering_competitors", label: "Discovering competitors", icon: Search, progress: 40 },
  { key: "analyzing_market", label: "Analyzing market & pricing", icon: TrendingUp, progress: 65 },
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

  return (
    <Card>
      <CardContent className="py-12 px-8">
        <div className="max-w-lg mx-auto">
          <div className="text-center mb-10">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="w-8 h-8 text-primary animate-pulse" />
            </div>
            <h3 className="text-xl font-semibold mb-1" data-testid="text-progress-title">
              AI is analyzing your product
            </h3>
            <p className="text-sm text-muted-foreground">
              This usually takes about a minute
            </p>
          </div>

          <Progress value={progress} className="h-2 mb-8" data-testid="progress-bar" />

          <div className="space-y-3">
            {stages.slice(0, -1).map((stage, i) => {
              const isActive = stage.key === currentStatus;
              const isDone = i < currentStageIndex && currentStatus !== "failed";
              const Icon = stage.icon;

              if (stage.key === "extracting_data" && currentStageIndex > 1) {
                return null;
              }

              return (
                <div
                  key={stage.key}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-md transition-all ${
                    isActive
                      ? "bg-primary/5 text-foreground"
                      : isDone
                      ? "text-muted-foreground"
                      : "text-muted-foreground/50"
                  }`}
                  data-testid={`progress-stage-${stage.key}`}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-chart-2 shrink-0" />
                  ) : isActive ? (
                    <Icon className="w-4 h-4 text-primary animate-spin shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-current shrink-0" />
                  )}
                  <span className="text-sm">{stage.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
