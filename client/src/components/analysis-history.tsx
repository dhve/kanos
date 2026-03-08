import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Analysis } from "@shared/schema";
import { Clock, Trash2, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AnalysisHistoryProps {
  analyses: Analysis[];
  activeId: number | null;
  onSelect: (id: number) => void;
}

export function AnalysisHistory({ analyses, activeId, onSelect }: AnalysisHistoryProps) {
  const { toast } = useToast();

  if (analyses.length === 0) return null;

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    try {
      await apiRequest("DELETE", `/api/analyses/${id}`);
      queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
      toast({ title: "Analysis deleted" });
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-3.5 h-3.5 text-chart-2" />;
      case "failed":
        return <AlertCircle className="w-3.5 h-3.5 text-destructive" />;
      default:
        return <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />;
    }
  };

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Clock className="w-4 h-4" />
          Recent Analyses
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {analyses.slice(0, 10).map((analysis) => (
          <div
            key={analysis.id}
            onClick={() => onSelect(analysis.id)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-colors hover-elevate ${
              activeId === analysis.id ? "bg-muted" : ""
            }`}
            data-testid={`history-item-${analysis.id}`}
          >
            {getStatusIcon(analysis.status)}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {analysis.productName || analysis.productInput}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {formatDate(analysis.createdAt)}
              </p>
            </div>
            {analysis.optimalPrice && (
              <span className="text-xs font-mono text-muted-foreground shrink-0">
                ${analysis.optimalPrice.toFixed(2)}
              </span>
            )}
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100"
              onClick={(e) => handleDelete(e, analysis.id)}
              data-testid={`button-delete-${analysis.id}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
