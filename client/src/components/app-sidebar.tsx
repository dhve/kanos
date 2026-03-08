import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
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
import logoPath from "@assets/Blue_Minimalist_Video_Game_Developer_Studio_Logo_1773007543883.png";
import { useAuth } from "@/hooks/use-auth";
import { LogOut } from "lucide-react";

interface AppSidebarProps {
  onAnalysisCreated: (id: number) => void;
  analyses: Analysis[];
  activeId: number | null;
  onSelect: (id: number) => void;
}

export function AppSidebar({ onAnalysisCreated, analyses, activeId, onSelect }: AppSidebarProps) {
  const { user, logout } = useAuth();

  return (
    <Sidebar variant="sidebar" collapsible="icon">
      <SidebarHeader className="px-4 py-3 border-b">
        <div className="flex items-center">
          <img src={logoPath} alt="kanos.ai" className="h-20 group-data-[collapsible=icon]:hidden" data-testid="img-app-logo" />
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

      <SidebarFooter className="group-data-[collapsible=icon]:hidden border-t p-3">
        {user && (
          <div className="flex items-center gap-3">
            {user.picture ? (
              <img
                src={user.picture}
                alt={user.name || "User"}
                className="w-8 h-8 rounded-full shrink-0"
                data-testid="img-user-avatar"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0 text-xs font-medium" data-testid="avatar-user-placeholder">
                {(user.name || user.email)?.[0]?.toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" data-testid="text-user-name">{user.name || "User"}</p>
              <p className="text-[11px] text-muted-foreground truncate" data-testid="text-user-email">{user.email}</p>
            </div>
            <button
              onClick={logout}
              className="p-1.5 rounded-md text-muted-foreground transition-colors"
              title="Sign out"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
