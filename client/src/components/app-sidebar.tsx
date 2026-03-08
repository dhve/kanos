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
import logoPath from "@assets/Blue_Minimalist_Video_Game_Developer_Studio_Logo_1773006167250.png";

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
        <div className="flex items-center">
          <img src={logoPath} alt="kanos.ai" className="h-12 group-data-[collapsible=icon]:hidden" data-testid="img-app-logo" />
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
