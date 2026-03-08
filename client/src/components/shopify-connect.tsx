import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link2, Unlink, Loader2, ExternalLink, LogIn, ChevronDown } from "lucide-react";
import { SiShopify } from "react-icons/si";

export function ShopifyConnect() {
  const [storeName, setStoreName] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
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
      toast({ title: "Shopify connected", description: "Your store is now linked to PriceWise AI." });
      window.history.replaceState({}, "", "/");
    }
    const error = params.get("shopify_error");
    if (error) {
      const messages: Record<string, string> = {
        missing_params: "Shopify didn't return the required data. Try again.",
        invalid_state: "Session expired. Please try connecting again.",
        token_failed: "Could not get access from Shopify. Check your app settings.",
        callback_failed: "Something went wrong during connection. Please try again.",
      };
      toast({ title: "Shopify connection failed", description: messages[error] || "Unknown error", variant: "destructive" });
      window.history.replaceState({}, "", "/");
    }
  }, []);

  const connectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/shopify/connect", { storeName, accessToken });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
      setShowForm(false);
      setStoreName("");
      setAccessToken("");
      toast({ title: "Shopify connected", description: "Your store is now linked to PriceWise AI." });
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

  const handleOAuthConnect = () => {
    if (!storeName.trim()) {
      toast({ title: "Store name required", description: "Enter your Shopify store name first", variant: "destructive" });
      return;
    }
    const cleanName = storeName.trim().replace(/\.myshopify\.com$/, "").replace(/^https?:\/\//, "");
    window.location.href = `/api/shopify/auth?shop=${encodeURIComponent(cleanName)}`;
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
    const oauthAvailable = status?.oauthAvailable;

    return (
      <Card>
        <CardContent className="py-4 px-4 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <SiShopify className="w-4 h-4 text-[#96BF48]" />
            <p className="text-sm font-semibold">Connect Shopify</p>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Your Shopify store name</label>
            <Input
              placeholder="my-store"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="text-sm"
              data-testid="input-shopify-store"
            />
            <p className="text-[10px] text-muted-foreground mt-1">Just the name — e.g. "my-shop" (not the full URL)</p>
          </div>

          {oauthAvailable ? (
            <>
              <Button
                className="w-full bg-[#96BF48] hover:bg-[#7ea33d] text-white"
                size="sm"
                disabled={!storeName.trim()}
                onClick={handleOAuthConnect}
                data-testid="button-shopify-oauth"
              >
                <LogIn className="w-3.5 h-3.5 mr-1.5" />
                Log in to Shopify
              </Button>
              <p className="text-[10px] text-muted-foreground text-center">
                You'll be redirected to Shopify to approve access, then sent right back here.
              </p>

              <button
                type="button"
                className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors mx-auto"
                onClick={() => setShowManualEntry(!showManualEntry)}
                data-testid="button-toggle-manual"
              >
                <ChevronDown className={`w-3 h-3 transition-transform ${showManualEntry ? "rotate-180" : ""}`} />
                Or connect with an access token
              </button>

              {showManualEntry && (
                <div className="space-y-3 pt-1 border-t">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Admin API access token</label>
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
                      className="inline-flex items-center gap-1 text-[10px] text-primary mt-1 hover:underline"
                    >
                      How to create a custom app token
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                  <Button
                    className="w-full"
                    size="sm"
                    variant="outline"
                    disabled={!storeName.trim() || !accessToken.trim() || connectMutation.isPending}
                    onClick={() => connectMutation.mutate()}
                    data-testid="button-shopify-connect"
                  >
                    {connectMutation.isPending ? (
                      <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />Connecting…</>
                    ) : (
                      <><Link2 className="w-3.5 h-3.5 mr-1.5" />Connect with token</>
                    )}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Admin API access token</label>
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
                  className="inline-flex items-center gap-1 text-[10px] text-primary mt-1 hover:underline"
                >
                  How to create a custom app token
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
              <Button
                className="w-full"
                size="sm"
                disabled={!storeName.trim() || !accessToken.trim() || connectMutation.isPending}
                onClick={() => connectMutation.mutate()}
                data-testid="button-shopify-connect"
              >
                {connectMutation.isPending ? (
                  <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />Connecting…</>
                ) : (
                  <><Link2 className="w-3.5 h-3.5 mr-1.5" />Connect</>
                )}
              </Button>
            </>
          )}

          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs text-muted-foreground"
            onClick={() => { setShowForm(false); setShowManualEntry(false); }}
            data-testid="button-shopify-cancel"
          >
            Cancel
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-dashed hover:border-[#96BF48]/40 transition-colors cursor-pointer" onClick={() => setShowForm(true)}>
      <CardContent className="py-3 px-4">
        <div className="flex items-center gap-2.5" data-testid="button-shopify-start-connect">
          <div className="w-8 h-8 rounded-lg bg-[#96BF48]/10 flex items-center justify-center shrink-0">
            <SiShopify className="w-4 h-4 text-[#96BF48]" />
          </div>
          <div>
            <p className="text-sm font-semibold">Link your Shopify store</p>
            <p className="text-[10px] text-muted-foreground">Auto-update prices from recommendations</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
