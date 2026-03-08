import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Unlink, Loader2, ExternalLink, ArrowRight } from "lucide-react";
import { SiShopify } from "react-icons/si";

export function ShopifyConnect() {
  const [storeName, setStoreName] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [step, setStep] = useState<"store" | "token">("store");
  const [showForm, setShowForm] = useState(false);
  const { toast } = useToast();

  const { data: status, isLoading } = useQuery<{
    connected: boolean;
    storeName?: string;
  }>({ queryKey: ["/api/shopify/status"] });

  const connectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/shopify/connect", { storeName: cleanStore, accessToken });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
      reset();
      toast({ title: "Shopify connected!", description: "Your store is linked. You can now push prices directly." });
    },
    onError: (err: any) => {
      toast({ title: "Connection failed", description: err.message || "Check your token and try again.", variant: "destructive" });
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
    setStep("store");
    setStoreName("");
    setAccessToken("");
  };

  const cleanStore = storeName.trim()
    .replace(/^https?:\/\//, "")
    .replace(/\.myshopify\.com.*$/, "")
    .replace(/\/$/, "");

  const adminUrl = cleanStore
    ? `https://${cleanStore}.myshopify.com/admin/settings/apps/development`
    : null;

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

  return (
    <Card>
      <CardContent className="py-4 px-4 space-y-3">
        <div className="flex items-center gap-2">
          <SiShopify className="w-4 h-4 text-[#96BF48]" />
          <p className="text-sm font-bold">Connect your Shopify store</p>
        </div>

        {step === "store" && (
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium mb-1.5">What's your store name?</p>
              <Input
                placeholder="my-store"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="text-sm h-9"
                autoFocus
                data-testid="input-shopify-store"
                onKeyDown={(e) => { if (e.key === "Enter" && cleanStore) setStep("token"); }}
              />
              <p className="text-[10px] text-muted-foreground mt-1">
                The part before <span className="font-medium">.myshopify.com</span>
              </p>
            </div>
            <Button
              className="w-full bg-primary text-primary-foreground font-semibold"
              disabled={!cleanStore}
              onClick={() => setStep("token")}
              data-testid="button-step-next"
            >
              Next <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
        )}

        {step === "token" && (
          <div className="space-y-3">
            <div className="rounded-lg bg-muted/60 border p-3 space-y-2">
              <p className="text-xs font-semibold">Get your access token (2 min)</p>
              <ol className="space-y-1">
                <li className="text-[11px] text-muted-foreground flex gap-1.5">
                  <span className="font-bold text-foreground shrink-0">1.</span>
                  <span>
                    <a
                      href={adminUrl ?? "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary font-semibold underline underline-offset-2 inline-flex items-center gap-0.5"
                    >
                      Open your store's app settings <ExternalLink className="w-3 h-3" />
                    </a>
                    {" "}→ click <span className="font-semibold text-foreground">Create an app</span>
                  </span>
                </li>
                <li className="text-[11px] text-muted-foreground flex gap-1.5">
                  <span className="font-bold text-foreground shrink-0">2.</span>
                  <span>Click <span className="font-semibold text-foreground">Configure Admin API scopes</span> → turn on <span className="font-semibold text-foreground">read_products</span> and <span className="font-semibold text-foreground">write_products</span> → Save</span>
                </li>
                <li className="text-[11px] text-muted-foreground flex gap-1.5">
                  <span className="font-bold text-foreground shrink-0">3.</span>
                  <span>Click the <span className="font-semibold text-foreground">API credentials</span> tab → <span className="font-semibold text-foreground">Install app</span> → copy the token</span>
                </li>
              </ol>
            </div>
            <div>
              <p className="text-xs font-medium mb-1.5">Paste your token here</p>
              <Input
                type="password"
                placeholder="shpat_..."
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                className="text-sm font-mono h-9"
                autoFocus
                data-testid="input-shopify-token"
                onKeyDown={(e) => { if (e.key === "Enter" && accessToken.trim()) connectMutation.mutate(); }}
              />
            </div>
            <Button
              className="w-full bg-[#96BF48] hover:bg-[#7ea33d] text-white font-semibold"
              disabled={!accessToken.trim() || connectMutation.isPending}
              onClick={() => connectMutation.mutate()}
              data-testid="button-shopify-connect"
            >
              {connectMutation.isPending
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Connecting…</>
                : <>Connect store</>}
            </Button>
            <button
              type="button"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors w-full text-center"
              onClick={() => setStep("store")}
            >
              ← Change store name
            </button>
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
