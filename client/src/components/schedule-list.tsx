import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Clock, Pause, Play, Trash2, Radio } from "lucide-react";
import { SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarSeparator } from "@/components/ui/sidebar";
import type { ScheduledAnalysis } from "@shared/schema";

function formatNextRun(date: string | Date) {
  const d = new Date(date);
  const now = new Date();
  const diff = d.getTime() - now.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (diff < 0) return "Running soon";
  if (hours < 1) return "< 1 hour";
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
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/schedules"] }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/schedules/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schedules"] });
      toast({ title: "Monitor removed" });
    },
  });

  const allSchedules = schedules || [];
  if (isLoading || !allSchedules.length) return null;

  const active = allSchedules.filter(s => s.enabled);
  const paused = allSchedules.filter(s => !s.enabled);
  const sorted = [...active, ...paused];

  return (
    <>
      <SidebarSeparator className="group-data-[collapsible=icon]:hidden mx-3" />
      <SidebarGroup className="group-data-[collapsible=icon]:hidden px-0 py-0">
        <SidebarGroupLabel className="px-4 py-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          <Radio className="w-3 h-3 text-chart-2" />
          Monitors
        </SidebarGroupLabel>
        <SidebarGroupContent className="px-2 pb-2 space-y-0.5">
          {sorted.map((schedule) => (
            <div
              key={schedule.id}
              className={`group flex items-center gap-2 px-2 py-2 rounded-lg transition-colors ${
                schedule.enabled ? "hover:bg-sidebar-accent/60" : "opacity-50 hover:bg-sidebar-accent/60"
              }`}
              data-testid={`schedule-item-${schedule.id}`}
            >
              <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${schedule.enabled ? "bg-chart-2" : "bg-muted-foreground"}`} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate" data-testid={`text-schedule-product-${schedule.id}`}>
                  {schedule.productInput}
                </p>
                <p className="text-[10px] text-muted-foreground leading-none mt-0.5">
                  {schedule.frequency.charAt(0).toUpperCase() + schedule.frequency.slice(1)}
                  {schedule.enabled && schedule.nextRunAt ? ` · ${formatNextRun(schedule.nextRunAt)}` : " · Paused"}
                </p>
              </div>
              <div className="flex gap-0.5 shrink-0 invisible group-hover:visible">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6"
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
                  className="h-6 w-6"
                  onClick={() => deleteMutation.mutate(schedule.id)}
                  disabled={deleteMutation.isPending}
                  data-testid={`button-delete-schedule-${schedule.id}`}
                >
                  <Trash2 className="w-3 h-3 text-muted-foreground" />
                </Button>
              </div>
            </div>
          ))}
        </SidebarGroupContent>
      </SidebarGroup>
    </>
  );
}
