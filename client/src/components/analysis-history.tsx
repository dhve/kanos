import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Analysis } from "@shared/schema";
import { History, Trash2, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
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
        return <CheckCircle2 className="w-3.5 h-3.5 text-chart-2 shrink-0" />;
      case "failed":
        return <AlertCircle className="w-3.5 h-3.5 text-destructive shrink-0" />;
      default:
        return <Loader2 className="w-3.5 h-3.5 text-primary animate-spin shrink-0" />;
    }
  };

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  };

  return (
    <Card>
      <CardHeader className="pb-2 pt-4 px-5">
        <CardTitle className="text-sm font-semibold flex items-center gap-2 text-muted-foreground uppercase tracking-widest">
          <History className="w-3.5 h-3.5" />
          Past Analyses
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3 space-y-0.5">
        {analyses.slice(0, 10).map((analysis) => {
          const isActive = activeId === analysis.id;
          return (
            <div
              key={analysis.id}
              onClick={() => onSelect(analysis.id)}
              className={`group flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
                isActive
                  ? "bg-primary/10 border border-primary/20"
                  : "hover:bg-muted/60 border border-transparent"
              }`}
              data-testid={`history-item-${analysis.id}`}
            >
              {getStatusIcon(analysis.status)}
              <div className="flex-1 min-w-0">
                <p className={`text-sm truncate ${isActive ? "font-semibold" : "font-medium"}`}>
                  {analysis.productName || analysis.productInput}
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {formatDate(analysis.createdAt)}
                </p>
              </div>
              {analysis.optimalPrice && (
                <span className={`text-xs font-mono font-semibold shrink-0 ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                  ${analysis.optimalPrice.toFixed(2)}
                </span>
              )}
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity hover:text-destructive hover:bg-destructive/10"
                onClick={(e) => handleDelete(e, analysis.id)}
                data-testid={`button-delete-${analysis.id}`}
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
