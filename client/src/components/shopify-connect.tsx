import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Unlink, Loader2, Copy, Check, ChevronRight, CircleCheck, Circle, ExternalLink } from "lucide-react";
import { SiShopify } from "react-icons/si";

function Copyable({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={copy}
      className="flex items-center gap-1.5 bg-muted/80 hover:bg-muted rounded px-2.5 py-1.5 w-full text-left transition-colors group"
      data-testid="button-copy-url"
    >
      <code className="text-[11px] flex-1 break-all text-foreground font-medium">{value}</code>
      {copied ? (
        <Check className="w-3.5 h-3.5 text-green-500 shrink-0" />
      ) : (
        <Copy className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground shrink-0 transition-colors" />
      )}
    </button>
  );
}

function StepNumber({ num, done }: { num: number; done: boolean }) {
  if (done) return <CircleCheck className="w-5 h-5 text-[#96BF48] shrink-0" />;
  return (
    <div className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
      <span className="text-[11px] font-bold">{num}</span>
    </div>
  );
}

export function ShopifyConnect() {
  const [storeName, setStoreName] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [step, setStep] = useState(1);
  const [connecting, setConnecting] = useState(false);
  const [accessToken, setAccessToken] = useState("");
  const [useToken, setUseToken] = useState(false);
  const { toast } = useToast();
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const origin = typeof window !== "undefined" ? window.location.origin : "";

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
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const manualConnectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/shopify/connect", { storeName, accessToken });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
      reset();
      toast({ title: "Shopify connected!", description: "Your store is linked." });
    },
    onError: (err: any) => {
      toast({ title: "Connection failed", description: err.message, variant: "destructive" });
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
    setStep(1);
    setStoreName("");
    setAccessToken("");
    setConnecting(false);
    setUseToken(false);
    if (pollRef.current) clearInterval(pollRef.current);
  };

  const handleOAuth = async () => {
    const clean = storeName.trim().replace(/\.myshopify\.com$/, "").replace(/^https?:\/\//, "");
    if (!clean) return;
    setConnecting(true);
    try {
      const res = await fetch(`/api/shopify/auth?shop=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (data.authUrl) {
        window.open(data.authUrl, "_blank", "noopener,noreferrer");
        setStep(3);
        pollRef.current = setInterval(async () => {
          try {
            const s = await fetch("/api/shopify/status");
            const d = await s.json();
            if (d.connected) {
              if (pollRef.current) clearInterval(pollRef.current);
              setConnecting(false);
              queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
              reset();
              toast({ title: "Shopify connected!", description: "Your store is linked. You can now push prices directly." });
            }
          } catch {}
        }, 2000);
        setTimeout(() => { if (pollRef.current) clearInterval(pollRef.current); setConnecting(false); }, 5 * 60 * 1000);
      } else {
        toast({ title: "Error", description: data.message || "Could not start Shopify login", variant: "destructive" });
        setConnecting(false);
      }
    } catch {
      toast({ title: "Error", description: "Could not connect to server", variant: "destructive" });
      setConnecting(false);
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

  if (!showForm) {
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
              <p className="text-[10px] text-muted-foreground">Push prices directly from reports</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const oauthReady = status?.oauthAvailable;
  const cleanStore = storeName.trim().replace(/\.myshopify\.com$/, "").replace(/^https?:\/\//, "");

  return (
    <Card>
      <CardContent className="py-4 px-4 space-y-4">
        <div className="flex items-center gap-2">
          <SiShopify className="w-4 h-4 text-[#96BF48]" />
          <p className="text-sm font-bold">Connect Shopify</p>
        </div>

        {oauthReady && step <= 2 && (
          <div className="space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5">
                <StepNumber num={1} done={step > 1} />
                <div className="flex-1 space-y-1.5">
                  <p className="text-xs font-semibold leading-tight">
                    Go to{" "}
                    <a href="https://partners.shopify.com/organizations" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 inline-flex items-center gap-0.5">
                      Shopify Partners <ExternalLink className="w-3 h-3" />
                    </a>
                    {" → App distribution"}
                  </p>
                  {step === 1 && (
                    <div className="space-y-2.5">
                      <ol className="space-y-1.5 text-[11px] text-muted-foreground">
                        <li className="flex gap-1.5"><span className="font-bold text-foreground shrink-0">1.</span><span>On that page, click the green <span className="font-semibold text-foreground">"Visit Dev Dashboard"</span> button</span></li>
                        <li className="flex gap-1.5"><span className="font-bold text-foreground shrink-0">2.</span><span>Click your app, then open <span className="font-semibold text-foreground">Configuration</span> in the left menu</span></li>
                        <li className="flex gap-1.5"><span className="font-bold text-foreground shrink-0">3.</span><span>Scroll to <span className="font-semibold text-foreground">URLs</span> and paste these two values:</span></li>
                      </ol>
                      <div>
                        <p className="text-[10px] text-muted-foreground mb-1">App URL</p>
                        <Copyable value={origin} />
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground mb-1">Allowed redirection URL(s)</p>
                        <Copyable value={`${origin}/api/shopify/callback`} />
                      </div>
                      <p className="text-[10px] text-muted-foreground">Then scroll down and click <span className="font-semibold text-foreground">Save</span>.</p>
                      <Button
                        size="sm"
                        className="w-full bg-primary text-primary-foreground"
                        onClick={() => setStep(2)}
                        data-testid="button-step1-done"
                      >
                        Done, I saved them
                        <ChevronRight className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <StepNumber num={2} done={step > 2} />
                <div className="flex-1 space-y-1.5">
                  <p className={`text-xs font-semibold leading-tight ${step < 2 ? "text-muted-foreground" : ""}`}>
                    Enter your store name and connect
                  </p>
                  {step === 2 && (
                    <div className="space-y-2">
                      <div>
                        <Input
                          placeholder="my-store"
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          className="text-sm h-9"
                          data-testid="input-shopify-store"
                          onKeyDown={(e) => { if (e.key === "Enter" && cleanStore) handleOAuth(); }}
                          autoFocus
                        />
                        <p className="text-[10px] text-muted-foreground mt-1">
                          Just the name from <span className="font-medium">my-store</span>.myshopify.com
                        </p>
                      </div>
                      <Button
                        className="w-full bg-[#96BF48] hover:bg-[#7ea33d] text-white font-semibold"
                        disabled={!cleanStore || connecting}
                        onClick={handleOAuth}
                        data-testid="button-shopify-oauth"
                      >
                        {connecting ? (
                          <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Waiting for Shopify…</>
                        ) : (
                          <>Connect to Shopify</>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {oauthReady && step === 3 && (
          <div className="text-center space-y-3 py-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#96BF48] mx-auto" />
            <div>
              <p className="text-sm font-semibold">Complete login in the new tab</p>
              <p className="text-xs text-muted-foreground mt-1">
                Click "Install app" on Shopify, then this page will update automatically.
              </p>
            </div>
          </div>
        )}

        {!oauthReady && (
          <div className="space-y-2.5">
            <p className="text-xs text-muted-foreground">
              Connect using your store's Admin API access token:
            </p>
            <Input
              placeholder="my-store"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="text-sm h-9"
              data-testid="input-shopify-store"
            />
            <Input
              type="password"
              placeholder="shpat_..."
              value={accessToken}
              onChange={(e) => setAccessToken(e.target.value)}
              className="text-sm font-mono h-9"
              data-testid="input-shopify-token"
            />
            <a
              href="https://help.shopify.com/en/manual/apps/app-types/custom-apps"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline"
            >
              How to create a custom app and get a token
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
                <>Connect</>
              )}
            </Button>
          </div>
        )}

        {oauthReady && !useToken && step <= 2 && (
          <button
            type="button"
            onClick={() => setUseToken(true)}
            className="text-[10px] text-muted-foreground hover:text-foreground transition-colors w-full text-center underline underline-offset-2"
          >
            Use an access token instead
          </button>
        )}

        {oauthReady && useToken && (
          <div className="space-y-2 border-t pt-3">
            <p className="text-[10px] text-muted-foreground font-medium">Manual connection</p>
            <Input
              placeholder="my-store"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="text-sm h-9"
              data-testid="input-shopify-store-manual"
            />
            <Input
              type="password"
              placeholder="shpat_..."
              value={accessToken}
              onChange={(e) => setAccessToken(e.target.value)}
              className="text-sm font-mono h-9"
              data-testid="input-shopify-token-manual"
            />
            <Button
              className="w-full bg-[#96BF48] hover:bg-[#7ea33d] text-white font-semibold"
              disabled={!storeName.trim() || !accessToken.trim() || manualConnectMutation.isPending}
              onClick={() => manualConnectMutation.mutate()}
              data-testid="button-shopify-connect-manual"
            >
              {manualConnectMutation.isPending ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Connecting…</>
              ) : (
                <>Connect with token</>
              )}
            </Button>
          </div>
        )}

        <button
          type="button"
          className="text-xs text-muted-foreground hover:text-foreground transition-colors w-full text-center"
          onClick={reset}
          data-testid="button-shopify-cancel"
        >
          Cancel
        </button>
      </CardContent>
    </Card>
  );
}
