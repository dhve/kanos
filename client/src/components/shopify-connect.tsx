import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Unlink, Loader2, ExternalLink, LogIn, Link2, Copy, Check } from "lucide-react";
import { SiShopify } from "react-icons/si";

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="space-y-0.5">
      <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
      <div className="flex items-center gap-1.5 bg-muted rounded px-2 py-1.5">
        <code className="text-[10px] flex-1 break-all text-foreground">{value}</code>
        <button onClick={copy} className="shrink-0 text-muted-foreground hover:text-foreground transition-colors">
          {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
        </button>
      </div>
    </div>
  );
}

export function ShopifyConnect() {
  const [storeName, setStoreName] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [accessToken, setAccessToken] = useState("");
  const [showManual, setShowManual] = useState(false);
  const { toast } = useToast();
  const origin = window.location.origin;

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

  const [connecting, setConnecting] = useState(false);

  const handleConnect = async () => {
    const clean = storeName.trim().replace(/\.myshopify\.com$/, "").replace(/^https?:\/\//, "");
    if (!clean) {
      toast({ title: "Enter your store name", variant: "destructive" });
      return;
    }
    if (status?.oauthAvailable) {
      setConnecting(true);
      try {
        const res = await fetch(`/api/shopify/auth?shop=${encodeURIComponent(clean)}`);
        const data = await res.json();
        if (data.authUrl) {
          window.open(data.authUrl, "_blank", "noopener,noreferrer");
          toast({ title: "Shopify login opened", description: "Complete the login in the new tab. This page will update automatically." });
          const interval = setInterval(async () => {
            const statusRes = await fetch("/api/shopify/status");
            const statusData = await statusRes.json();
            if (statusData.connected) {
              clearInterval(interval);
              setConnecting(false);
              setShowForm(false);
              queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
              toast({ title: "Shopify connected!", description: "Your store is linked. You can now push prices directly." });
            }
          }, 2000);
          setTimeout(() => { clearInterval(interval); setConnecting(false); }, 5 * 60 * 1000);
        } else {
          toast({ title: "Error", description: data.message || "Could not start Shopify login", variant: "destructive" });
          setConnecting(false);
        }
      } catch {
        toast({ title: "Error", description: "Could not connect to server", variant: "destructive" });
        setConnecting(false);
      }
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

          {status?.oauthAvailable && (
            <div className="rounded-lg border bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800 p-2.5 space-y-2">
              <button
                type="button"
                className="flex items-center justify-between w-full text-left"
                onClick={() => setShowSetup(s => !s)}
              >
                <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                  First time? Configure your Shopify app
                </span>
                <span className="text-[10px] text-amber-600 dark:text-amber-400">{showSetup ? "hide" : "show"}</span>
              </button>
              {showSetup && (
                <div className="space-y-2 pt-1 border-t border-amber-200 dark:border-amber-700">
                  <p className="text-[10px] text-amber-700 dark:text-amber-400">
                    In your <a href="https://partners.shopify.com" target="_blank" rel="noopener noreferrer" className="underline font-medium">Shopify Partners app</a> settings, paste these exact values:
                  </p>
                  <CopyField label="App URL" value={origin} />
                  <CopyField label="Allowed redirect URL" value={`${origin}/api/shopify/callback`} />
                  <p className="text-[10px] text-amber-700 dark:text-amber-400">
                    Then come back here and connect your store.
                  </p>
                </div>
              )}
            </div>
          )}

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
              disabled={!storeName.trim() || connecting}
              onClick={handleConnect}
              data-testid="button-shopify-oauth"
            >
              {connecting ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Waiting for Shopify…</>
              ) : (
                <><LogIn className="w-4 h-4 mr-2" />Connect to Shopify</>
              )}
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
