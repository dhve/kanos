import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Unlink, Loader2, ExternalLink, ChevronRight } from "lucide-react";
import { SiShopify } from "react-icons/si";

const STEPS = [
  {
    label: "Open your Shopify store admin",
    detail: (store: string) => (
      <p className="text-[11px] text-muted-foreground leading-snug">
        Go to{" "}
        <span className="font-semibold text-foreground">
          {store ? `${store}.myshopify.com/admin` : "your-store.myshopify.com/admin"}
        </span>
        {" "}→ <span className="font-semibold text-foreground">Settings</span>{" "}
        → click <span className="font-semibold text-foreground">Apps</span>{" "}
        (not "Sales channels")
      </p>
    ),
  },
  {
    label: 'Click "Develop apps", then "Create an app"',
    detail: () => (
      <p className="text-[11px] text-muted-foreground leading-snug">
        On the Apps page, scroll to the bottom and click{" "}
        <span className="font-semibold text-foreground">Develop apps</span>.
        Then click <span className="font-semibold text-foreground">Create an app</span> and name it anything (e.g. "Kanos").
      </p>
    ),
  },
  {
    label: "Set permissions",
    detail: () => (
      <p className="text-[11px] text-muted-foreground leading-snug">
        Inside your new app, click{" "}
        <span className="font-semibold text-foreground">Configure Admin API scopes</span>.
        Turn on{" "}
        <span className="font-semibold text-foreground">read_products</span> and{" "}
        <span className="font-semibold text-foreground">write_products</span>, then click{" "}
        <span className="font-semibold text-foreground">Save</span>.
      </p>
    ),
  },
  {
    label: "Install and copy your token",
    detail: () => (
      <p className="text-[11px] text-muted-foreground leading-snug">
        Click the <span className="font-semibold text-foreground">API credentials</span> tab,
        then <span className="font-semibold text-foreground">Install app</span>.
        Copy the <span className="font-semibold text-foreground">Admin API access token</span>{" "}
        (starts with <code className="font-mono">shpat_</code>).
        Paste it below.
      </p>
    ),
  },
];

export function ShopifyConnect() {
  const [showForm, setShowForm] = useState(false);
  const [step, setStep] = useState(0);
  const [storeName, setStoreName] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const { toast } = useToast();

  const { data: status, isLoading } = useQuery<{
    connected: boolean;
    storeName?: string;
    oauthAvailable?: boolean;
  }>({
    queryKey: ["/api/shopify/status"],
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("shopify_connected") === "true") {
      queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
      toast({ title: "Shopify connected!", description: "Your store is linked." });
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
      reset();
      toast({ title: "Shopify connected!", description: "Your store is linked. You can now push prices directly." });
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
    setStep(0);
    setStoreName("");
    setAccessToken("");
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

  const cleanStore = storeName.trim().replace(/\.myshopify\.com$/, "").replace(/^https?:\/\//, "");

  return (
    <Card>
      <CardContent className="py-4 px-4 space-y-4">
        <div className="flex items-center gap-2">
          <SiShopify className="w-4 h-4 text-[#96BF48]" />
          <p className="text-sm font-bold">Connect your Shopify store</p>
        </div>

        <div className="space-y-3">
          {STEPS.map((s, i) => {
            const isActive = step === i;
            const isDone = step > i;
            const isPending = step < i;
            return (
              <div key={i} className={`rounded-lg border p-3 space-y-1.5 transition-colors ${isActive ? "border-primary/40 bg-primary/5" : isDone ? "border-[#96BF48]/30 bg-[#96BF48]/5" : "border-transparent bg-muted/40 opacity-50"}`}>
                <div className="flex items-center gap-2">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold ${isDone ? "bg-[#96BF48] text-white" : isActive ? "bg-primary text-primary-foreground" : "bg-muted-foreground/30 text-muted-foreground"}`}>
                    {isDone ? "✓" : i + 1}
                  </div>
                  <p className={`text-xs font-semibold ${isPending ? "text-muted-foreground" : "text-foreground"}`}>{s.label}</p>
                </div>
                {isActive && (
                  <div className="pl-7 space-y-2">
                    {s.detail(storeName)}
                    {i === 0 && (
                      <div className="space-y-1.5">
                        <Input
                          placeholder="my-store"
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          className="text-sm h-8"
                          data-testid="input-shopify-store"
                          autoFocus
                        />
                        <p className="text-[10px] text-muted-foreground">Enter your store name first — we'll build the link for you.</p>
                        <a
                          href={cleanStore ? `https://${cleanStore}.myshopify.com/admin/settings/apps` : "https://shopify.com/admin/settings/apps"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-primary font-medium hover:underline"
                        >
                          Open my store settings <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                    {i < STEPS.length - 1 ? (
                      <Button
                        size="sm"
                        className="bg-primary text-primary-foreground w-full font-semibold"
                        disabled={i === 0 && !cleanStore}
                        onClick={() => setStep(i + 1)}
                        data-testid={`button-step-${i + 1}-next`}
                      >
                        Done <ChevronRight className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    ) : (
                      <div className="space-y-2 pt-1">
                        <Input
                          type="password"
                          placeholder="shpat_xxxxxxxxxxxxxxxxxxxx"
                          value={accessToken}
                          onChange={(e) => setAccessToken(e.target.value)}
                          className="text-sm font-mono h-9"
                          autoFocus
                          data-testid="input-shopify-token"
                        />
                        <Button
                          className="w-full bg-[#96BF48] hover:bg-[#7ea33d] text-white font-semibold"
                          disabled={!cleanStore || !accessToken.trim() || connectMutation.isPending}
                          onClick={() => connectMutation.mutate()}
                          data-testid="button-shopify-connect"
                        >
                          {connectMutation.isPending ? (
                            <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Connecting…</>
                          ) : (
                            <>Connect store</>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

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
