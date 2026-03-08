import { Button } from "@/components/ui/button";
import type { Analysis } from "@shared/schema";
import { CheckCircle2, Loader2, AlertCircle, Trash2, MapPin } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AnalysisHistoryProps {
  analyses: Analysis[];
  activeId: number | null;
  onSelect: (id: number) => void;
}

export function AnalysisHistory({ analyses, activeId, onSelect }: AnalysisHistoryProps) {
  const { toast } = useToast();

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
      case "completed": return <CheckCircle2 className="w-3 h-3 text-chart-2 shrink-0" />;
      case "failed": return <AlertCircle className="w-3 h-3 text-destructive shrink-0" />;
      default: return <Loader2 className="w-3 h-3 text-primary animate-spin shrink-0" />;
    }
  };

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <div className="space-y-0.5">
      {analyses.slice(0, 12).map((analysis) => {
        const isActive = activeId === analysis.id;
        return (
          <div
            key={analysis.id}
            onClick={() => onSelect(analysis.id)}
            className={`group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer transition-colors ${
              isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "hover:bg-sidebar-accent/60"
            }`}
            data-testid={`history-item-${analysis.id}`}
          >
            {getStatusIcon(analysis.status)}
            <div className="flex-1 min-w-0">
              <p className={`text-xs truncate ${isActive ? "font-semibold" : "font-medium"}`}>
                {analysis.productName || analysis.productInput}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                {analysis.businessType === "in_person" && (
                  <MapPin className="w-2.5 h-2.5 text-orange-500 shrink-0" />
                )}
                <p className="text-[10px] text-muted-foreground leading-none">
                  {formatDate(analysis.createdAt)}
                </p>
              </div>
            </div>
            {analysis.optimalPrice && (
              <span className={`text-xs font-mono font-semibold shrink-0 ${isActive ? "text-foreground" : "text-muted-foreground"}`}>
                ${analysis.optimalPrice.toFixed(2)}
              </span>
            )}
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6 shrink-0 invisible group-hover:visible"
              onClick={(e) => handleDelete(e, analysis.id)}
              data-testid={`button-delete-${analysis.id}`}
            >
              <Trash2 className="w-3 h-3 text-muted-foreground" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}
