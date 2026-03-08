import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Unlink, Loader2, ExternalLink, ChevronRight, Eye, EyeOff } from "lucide-react";
import { SiShopify } from "react-icons/si";

export function ShopifyConnect() {
  const [storeName, setStoreName] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const { toast } = useToast();

  const { data: status, isLoading } = useQuery<{
    connected: boolean;
    storeName?: string;
  }>({ queryKey: ["/api/shopify/status"] });

  const connectMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/shopify/connect", {
      storeName: cleanStore,
      accessToken: accessToken.trim(),
    }),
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

  const reset = () => {
    setShowForm(false);
    setStoreName("");
    setAccessToken("");
    setShowToken(false);
  };

  const cleanStore = storeName.trim()
    .replace(/^https?:\/\//, "")
    .replace(/\.myshopify\.com.*$/, "")
    .replace(/\/$/, "");

  if (isLoading) return null;

  if (status?.connected) {
    return (
      <Card className="border-[#96BF48]/25 bg-[#96BF48]/5">
        <CardContent className="py-3 px-4">
          <div className="flex items-center gap-2">
            <SiShopify className="w-4 h-4 text-[#96BF48] shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold truncate" data-testid="text-shopify-store">{status.storeName}</p>
              <p className="text-[10px] text-muted-foreground">Shopify connected</p>
            </div>
            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
              onClick={() => disconnectMutation.mutate()} disabled={disconnectMutation.isPending} data-testid="button-shopify-disconnect">
              <Unlink className="w-3 h-3 mr-1" /> Disconnect
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!showForm) {
    return (
      <Card className="border-dashed hover:border-[#96BF48]/40 transition-colors cursor-pointer group" onClick={() => setShowForm(true)}>
        <CardContent className="py-3 px-4">
          <div className="flex items-center gap-2.5" data-testid="button-shopify-start-connect">
            <div className="w-8 h-8 rounded-lg bg-[#96BF48]/10 flex items-center justify-center shrink-0 group-hover:bg-[#96BF48]/20 transition-colors">
              <SiShopify className="w-4 h-4 text-[#96BF48]" />
            </div>
            <div>
              <p className="text-sm font-semibold">Link your Shopify store</p>
              <p className="text-[10px] text-muted-foreground">Push prices directly from reports</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="py-4 px-4 space-y-3">
        <div className="flex items-center gap-2">
          <SiShopify className="w-4 h-4 text-[#96BF48]" />
          <p className="text-sm font-bold">Connect your Shopify store</p>
        </div>

        <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
          <p className="text-[11px] font-semibold text-foreground">How to get your access token:</p>
          <ol className="text-[10px] text-muted-foreground space-y-1.5 list-none pl-0">
            <li className="flex gap-1.5">
              <span className="text-[#96BF48] font-bold shrink-0">1.</span>
              <span>Open your <a href="https://partners.shopify.com" target="_blank" rel="noopener noreferrer" className="text-[#96BF48] underline font-medium inline-flex items-center gap-0.5">Shopify Dev Dashboard <ExternalLink className="w-2.5 h-2.5" /></a></span>
            </li>
            <li className="flex gap-1.5">
              <span className="text-[#96BF48] font-bold shrink-0">2.</span>
              <span>Click your app <ChevronRight className="w-2.5 h-2.5 inline" /> <strong>Settings</strong> (left sidebar)</span>
            </li>
            <li className="flex gap-1.5">
              <span className="text-[#96BF48] font-bold shrink-0">3.</span>
              <span>Under <strong>Client credentials</strong>, click <strong>Install app</strong> on your store</span>
            </li>
            <li className="flex gap-1.5">
              <span className="text-[#96BF48] font-bold shrink-0">4.</span>
              <span>Copy the <strong>Admin API access token</strong> and paste it below</span>
            </li>
          </ol>
        </div>

        <div className="space-y-2">
          <div>
            <Input
              placeholder="your-store-name"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="text-sm h-9"
              autoFocus
              data-testid="input-shopify-store"
            />
            <p className="text-[10px] text-muted-foreground mt-0.5">
              From <span className="font-medium">your-store</span>.myshopify.com
            </p>
          </div>

          <div className="relative">
            <Input
              type={showToken ? "text" : "password"}
              placeholder="shpat_xxxxxxxxxxxxxxxxxxxxx"
              value={accessToken}
              onChange={(e) => setAccessToken(e.target.value)}
              className="text-sm h-9 pr-9 font-mono"
              data-testid="input-shopify-token"
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={() => setShowToken(!showToken)}
            >
              {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <Button
          className="w-full bg-[#96BF48] hover:bg-[#7ea33d] text-white font-semibold"
          disabled={!cleanStore || !accessToken.trim() || connectMutation.isPending}
          onClick={() => connectMutation.mutate()}
          data-testid="button-shopify-connect"
        >
          {connectMutation.isPending ? (
            <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Connecting…</>
          ) : (
            "Connect"
          )}
        </Button>

        <button type="button"
          className="text-xs text-muted-foreground hover:text-foreground transition-colors w-full text-center"
          onClick={reset} data-testid="button-shopify-cancel">
          Cancel
        </button>
      </CardContent>
    </Card>
  );
}
