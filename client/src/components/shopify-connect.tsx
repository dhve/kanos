import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Unlink, Loader2, ExternalLink, ChevronRight, Eye, EyeOff } from "lucide-react";
import { SiShopify } from "react-icons/si";
import { SidebarGroup, SidebarGroupContent, SidebarSeparator } from "@/components/ui/sidebar";

export function ShopifyConnect() {
  const [storeName, setStoreName] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const { toast } = useToast();

  const { data: status, isLoading } = useQuery<{ connected: boolean; storeName?: string }>({
    queryKey: ["/api/shopify/status"],
  });

  const cleanStore = storeName.trim()
    .replace(/^https?:\/\//, "")
    .replace(/\.myshopify\.com.*$/, "")
    .replace(/\/$/, "");

  const connectMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/shopify/connect", { storeName: cleanStore, accessToken: accessToken.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
      toast({ title: "Shopify connected!", description: "Your store is linked. You can now push prices directly." });
      reset();
    },
    onError: (err: any) => {
      toast({ title: "Connection failed", description: err.message || "Check your store name and token.", variant: "destructive" });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: () => apiRequest("DELETE", "/api/shopify/disconnect"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
      toast({ title: "Shopify disconnected" });
    },
  });

  const reset = () => { setShowForm(false); setStoreName(""); setAccessToken(""); setShowToken(false); };

  if (isLoading) return null;

  if (status?.connected) {
    return (
      <>
        <SidebarSeparator className="group-data-[collapsible=icon]:hidden mx-3" />
        <SidebarGroup className="group-data-[collapsible=icon]:hidden px-0 py-0">
          <SidebarGroupContent className="px-3 py-2">
            <div className="flex items-center gap-2 px-2 py-2 rounded-lg bg-[#96BF48]/8 border border-[#96BF48]/20">
              <SiShopify className="w-3.5 h-3.5 text-[#96BF48] shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate" data-testid="text-shopify-store">{status.storeName}</p>
                <p className="text-[10px] text-muted-foreground">Connected</p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs text-muted-foreground"
                onClick={() => disconnectMutation.mutate()}
                disabled={disconnectMutation.isPending}
                data-testid="button-shopify-disconnect"
              >
                <Unlink className="w-3 h-3" />
              </Button>
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </>
    );
  }

  if (!showForm) {
    return (
      <>
        <SidebarSeparator className="group-data-[collapsible=icon]:hidden mx-3" />
        <SidebarGroup className="group-data-[collapsible=icon]:hidden px-0 py-0">
          <SidebarGroupContent className="px-3 py-2">
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="w-full flex items-center gap-2.5 px-2 py-2.5 rounded-lg border border-dashed border-border hover-elevate transition-colors text-left"
              data-testid="button-shopify-start-connect"
            >
              <div className="w-6 h-6 rounded-md bg-[#96BF48]/10 flex items-center justify-center shrink-0">
                <SiShopify className="w-3 h-3 text-[#96BF48]" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground leading-none">Link Shopify store</p>
                <p className="text-[10px] text-muted-foreground mt-0.5 leading-none">Push prices from reports</p>
              </div>
            </button>
          </SidebarGroupContent>
        </SidebarGroup>
      </>
    );
  }

  return (
    <>
      <SidebarSeparator className="group-data-[collapsible=icon]:hidden mx-3" />
      <SidebarGroup className="group-data-[collapsible=icon]:hidden px-0 py-0">
        <SidebarGroupContent className="px-3 py-2 space-y-2.5">
          <div className="flex items-center gap-2 px-1">
            <SiShopify className="w-3.5 h-3.5 text-[#96BF48]" />
            <p className="text-xs font-semibold">Connect Shopify</p>
          </div>

          <div className="rounded-lg border bg-muted/30 p-2.5 space-y-1.5">
            <p className="text-[10px] font-semibold">How to get your access token:</p>
            <ol className="text-[10px] text-muted-foreground space-y-1 list-none pl-0">
              <li className="flex gap-1.5"><span className="text-[#96BF48] font-bold shrink-0">1.</span><span>Open <a href="https://partners.shopify.com" target="_blank" rel="noopener noreferrer" className="text-[#96BF48] underline inline-flex items-center gap-0.5">Shopify Dev Dashboard <ExternalLink className="w-2 h-2" /></a></span></li>
              <li className="flex gap-1.5"><span className="text-[#96BF48] font-bold shrink-0">2.</span><span>App <ChevronRight className="w-2.5 h-2.5 inline" /> Settings (left sidebar)</span></li>
              <li className="flex gap-1.5"><span className="text-[#96BF48] font-bold shrink-0">3.</span><span>Client credentials → Install app</span></li>
              <li className="flex gap-1.5"><span className="text-[#96BF48] font-bold shrink-0">4.</span><span>Copy the Admin API access token</span></li>
            </ol>
          </div>

          <div className="space-y-1.5">
            <Input
              placeholder="your-store-name"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="text-xs h-8 bg-card"
              autoFocus
              data-testid="input-shopify-store"
            />
            <p className="text-[10px] text-muted-foreground px-0.5">From <span className="font-medium">your-store</span>.myshopify.com</p>
            <div className="relative">
              <Input
                type={showToken ? "text" : "password"}
                placeholder="shpat_xxxxxxxxxxxxx"
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                className="text-xs h-8 bg-card pr-8 font-mono"
                data-testid="input-shopify-token"
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setShowToken(!showToken)}
              >
                {showToken ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              </button>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="flex-1 text-xs"
              onClick={reset}
              data-testid="button-shopify-cancel"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="flex-1 text-xs bg-[#96BF48] hover:bg-[#96BF48] text-white"
              disabled={!cleanStore || !accessToken.trim() || connectMutation.isPending}
              onClick={() => connectMutation.mutate()}
              data-testid="button-shopify-connect"
            >
              {connectMutation.isPending ? <><Loader2 className="w-3 h-3 animate-spin" />Connecting…</> : "Connect"}
            </Button>
          </div>
        </SidebarGroupContent>
      </SidebarGroup>
    </>
  );
}
