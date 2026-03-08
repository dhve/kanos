import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Clock, Pause, Play, Trash2, Radio } from "lucide-react";
import type { ScheduledAnalysis } from "@shared/schema";

function formatFrequency(f: string) {
  return f.charAt(0).toUpperCase() + f.slice(1);
}

function formatNextRun(date: string | Date) {
  const d = new Date(date);
  const now = new Date();
  const diff = d.getTime() - now.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (diff < 0) return "Running soon…";
  if (hours < 1) return "Less than an hour";
  if (hours < 24) return `In ${hours}h`;
  return `In ${days}d`;
}

export function ScheduleList() {
  const { toast } = useToast();
  const { data: schedules, isLoading } = useQuery<ScheduledAnalysis[]>({
    queryKey: ["/api/schedules"],
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) =>
      apiRequest("PATCH", `/api/schedules/${id}`, { enabled }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schedules"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/schedules/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schedules"] });
      toast({ title: "Monitor removed" });
    },
  });

  const activeSchedules = schedules?.filter(s => s.enabled) || [];
  const pausedSchedules = schedules?.filter(s => !s.enabled) || [];
  const allSchedules = [...activeSchedules, ...pausedSchedules];

  if (isLoading || !allSchedules.length) return null;

  return (
    <Card>
      <div className="px-5 pt-4 pb-1">
        <div className="flex items-center gap-2">
          <Radio className="w-3.5 h-3.5 text-chart-2" />
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Active Monitors</p>
        </div>
      </div>
      <CardContent className="pt-2 pb-4 px-5 space-y-2">
        {allSchedules.map((schedule) => (
          <div
            key={schedule.id}
            className={`flex items-center gap-3 rounded-lg border p-3 transition-colors ${
              schedule.enabled ? "bg-chart-2/5 border-chart-2/20" : "bg-muted/30 border-border opacity-60"
            }`}
            data-testid={`schedule-item-${schedule.id}`}
          >
            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
              schedule.enabled ? "bg-chart-2/15" : "bg-muted"
            }`}>
              <Clock className={`w-3.5 h-3.5 ${schedule.enabled ? "text-chart-2" : "text-muted-foreground"}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold truncate" data-testid={`text-schedule-product-${schedule.id}`}>
                {schedule.productInput}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {formatFrequency(schedule.frequency)}
                {schedule.enabled && schedule.nextRunAt && ` · Next: ${formatNextRun(schedule.nextRunAt)}`}
                {!schedule.enabled && " · Paused"}
              </p>
            </div>
            <div className="flex gap-1 shrink-0">
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                onClick={() => toggleMutation.mutate({ id: schedule.id, enabled: !schedule.enabled })}
                disabled={toggleMutation.isPending}
                data-testid={`button-toggle-schedule-${schedule.id}`}
              >
                {schedule.enabled
                  ? <Pause className="w-3 h-3 text-muted-foreground" />
                  : <Play className="w-3 h-3 text-chart-2" />}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                onClick={() => deleteMutation.mutate(schedule.id)}
                disabled={deleteMutation.isPending}
                data-testid={`button-delete-schedule-${schedule.id}`}
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
