import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { AnalysisForm } from "@/components/analysis-form";
import { AnalysisHistory } from "@/components/analysis-history";
import { ScheduleList } from "@/components/schedule-list";
import { ShopifyConnect } from "@/components/shopify-connect";
import type { Analysis } from "@shared/schema";
import { TrendingUp } from "lucide-react";

interface AppSidebarProps {
  onAnalysisCreated: (id: number) => void;
  analyses: Analysis[];
  activeId: number | null;
  onSelect: (id: number) => void;
}

export function AppSidebar({ onAnalysisCreated, analyses, activeId, onSelect }: AppSidebarProps) {
  return (
    <Sidebar variant="sidebar" collapsible="icon">
      <SidebarHeader className="px-4 py-3 border-b">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <TrendingUp className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          <div className="group-data-[collapsible=icon]:hidden">
            <p className="text-sm font-bold tracking-tight leading-none" data-testid="text-app-title">Kanos</p>
            <p className="text-[10px] text-muted-foreground leading-none mt-0.5">AI Pricing Consultant</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-0">
        <SidebarGroup className="group-data-[collapsible=icon]:hidden px-0 py-0">
          <SidebarGroupContent className="px-3 pt-4 pb-3">
            <AnalysisForm onAnalysisCreated={onAnalysisCreated} />
          </SidebarGroupContent>
        </SidebarGroup>

        <ScheduleList />

        <ShopifyConnect />

        {analyses.length > 0 && (
          <>
            <SidebarSeparator className="group-data-[collapsible=icon]:hidden mx-3" />
            <SidebarGroup className="group-data-[collapsible=icon]:hidden px-0 py-0">
              <SidebarGroupLabel className="px-4 py-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                History
              </SidebarGroupLabel>
              <SidebarGroupContent className="px-2 pb-3">
                <AnalysisHistory
                  analyses={analyses}
                  activeId={activeId}
                  onSelect={onSelect}
                />
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
