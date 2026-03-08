import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Unlink, Loader2, ExternalLink, LogIn, Link2 } from "lucide-react";
import { SiShopify } from "react-icons/si";

export function ShopifyConnect() {
  const [storeName, setStoreName] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [accessToken, setAccessToken] = useState("");
  const [showManual, setShowManual] = useState(false);
  const { toast } = useToast();

  const { data: status, isLoading } = useQuery<{
    connected: boolean;
    storeName?: string;
    shopDomain?: string;
    oauthAvailable?: boolean;
  }>({
    queryKey: ["/api/shopify/status"],
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("shopify_connected") === "true") {
      queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
      toast({ title: "Shopify connected!", description: "Your store is linked. You can now push prices directly." });
      window.history.replaceState({}, "", "/");
    }
    const error = params.get("shopify_error");
    if (error) {
      const messages: Record<string, string> = {
        missing_params: "Shopify didn't return the expected data. Please try again.",
        invalid_state: "Session expired. Please try again.",
        token_failed: "Couldn't complete the connection. Please try again.",
        callback_failed: "Something went wrong. Please try again.",
      };
      toast({ title: "Connection failed", description: messages[error] || "Please try again.", variant: "destructive" });
      window.history.replaceState({}, "", "/");
    }
  }, []);

  const manualConnectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/shopify/connect", { storeName, accessToken });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
      setShowForm(false);
      setStoreName("");
      setAccessToken("");
      toast({ title: "Shopify connected!", description: "Your store is linked." });
    },
    onError: (err: any) => {
      toast({ title: "Connection failed", description: err.message, variant: "destructive" });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/shopify/disconnect");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
      toast({ title: "Shopify disconnected" });
    },
  });

  const handleConnect = () => {
    const clean = storeName.trim().replace(/\.myshopify\.com$/, "").replace(/^https?:\/\//, "");
    if (!clean) {
      toast({ title: "Enter your store name", variant: "destructive" });
      return;
    }
    if (status?.oauthAvailable) {
      window.location.href = `/api/shopify/auth?shop=${encodeURIComponent(clean)}`;
    } else {
      setShowManual(true);
    }
  };

  if (isLoading) return null;

  if (status?.connected) {
    return (
      <Card className="border-[#96BF48]/25 bg-[#96BF48]/5">
        <CardContent className="py-3 px-4">
          <div className="flex items-center gap-2">
            <SiShopify className="w-4 h-4 text-[#96BF48] shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-foreground truncate" data-testid="text-shopify-store">
                {status.storeName}
              </p>
              <p className="text-[10px] text-muted-foreground">Shopify connected</p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
              onClick={() => disconnectMutation.mutate()}
              disabled={disconnectMutation.isPending}
              data-testid="button-shopify-disconnect"
            >
              <Unlink className="w-3 h-3 mr-1" />
              Disconnect
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (showForm) {
    return (
      <Card>
        <CardContent className="py-4 px-4 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <SiShopify className="w-4 h-4 text-[#96BF48]" />
            <p className="text-sm font-semibold">Connect your Shopify store</p>
          </div>

          <div>
            <Input
              placeholder="your-store-name"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="text-sm"
              data-testid="input-shopify-store"
              onKeyDown={(e) => { if (e.key === "Enter" && storeName.trim()) handleConnect(); }}
            />
            <p className="text-[10px] text-muted-foreground mt-1">
              Your store name from <span className="font-medium">your-store.myshopify.com</span>
            </p>
          </div>

          {!showManual ? (
            <Button
              className="w-full bg-[#96BF48] hover:bg-[#7ea33d] text-white font-semibold"
              disabled={!storeName.trim()}
              onClick={handleConnect}
              data-testid="button-shopify-oauth"
            >
              <LogIn className="w-4 h-4 mr-2" />
              {status?.oauthAvailable ? "Connect to Shopify" : "Connect to Shopify"}
            </Button>
          ) : (
            <div className="space-y-2 pt-1 border-t">
              <p className="text-xs text-muted-foreground">
                Paste the Admin API access token from your Shopify custom app:
              </p>
              <Input
                type="password"
                placeholder="shpat_..."
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                className="text-sm font-mono"
                data-testid="input-shopify-token"
              />
              <a
                href="https://help.shopify.com/en/manual/apps/app-types/custom-apps"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline"
              >
                How to get this token
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
              <Button
                className="w-full bg-[#96BF48] hover:bg-[#7ea33d] text-white font-semibold"
                disabled={!storeName.trim() || !accessToken.trim() || manualConnectMutation.isPending}
                onClick={() => manualConnectMutation.mutate()}
                data-testid="button-shopify-connect"
              >
                {manualConnectMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Connecting…</>
                ) : (
                  <><Link2 className="w-4 h-4 mr-2" />Connect</>
                )}
              </Button>
            </div>
          )}

          {status?.oauthAvailable && (
            <p className="text-[10px] text-center text-muted-foreground">
              You'll log in on Shopify and be right back. Takes 10 seconds.
            </p>
          )}

          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors w-full text-center"
            onClick={() => { setShowForm(false); setShowManual(false); }}
            data-testid="button-shopify-cancel"
          >
            Cancel
          </button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className="border-dashed hover:border-[#96BF48]/40 transition-colors cursor-pointer group"
      onClick={() => setShowForm(true)}
    >
      <CardContent className="py-3 px-4">
        <div className="flex items-center gap-2.5" data-testid="button-shopify-start-connect">
          <div className="w-8 h-8 rounded-lg bg-[#96BF48]/10 flex items-center justify-center shrink-0 group-hover:bg-[#96BF48]/20 transition-colors">
            <SiShopify className="w-4 h-4 text-[#96BF48]" />
          </div>
          <div>
            <p className="text-sm font-semibold">Link your Shopify store</p>
            <p className="text-[10px] text-muted-foreground">Push prices directly from recommendations</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
