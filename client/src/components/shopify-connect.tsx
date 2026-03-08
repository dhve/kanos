import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Unlink, Loader2 } from "lucide-react";
import { SiShopify } from "react-icons/si";

export function ShopifyConnect() {
  const [storeName, setStoreName] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const { toast } = useToast();
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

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
    setConnecting(false);
    if (pollRef.current) clearInterval(pollRef.current);
  };

  const handleConnect = async () => {
    const clean = storeName.trim()
      .replace(/^https?:\/\//, "")
      .replace(/\.myshopify\.com.*$/, "")
      .replace(/\/$/, "");
    if (!clean) return;

    setConnecting(true);
    try {
      const res = await fetch(`/api/shopify/auth?shop=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (data.authUrl) {
        window.open(data.authUrl, "_blank", "noopener,noreferrer");
        pollRef.current = setInterval(async () => {
          try {
            const s = await fetch("/api/shopify/status");
            const d = await s.json();
            if (d.connected) {
              if (pollRef.current) clearInterval(pollRef.current);
              queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
              reset();
              toast({ title: "Shopify connected!", description: "Your store is linked. You can now push prices directly." });
            }
          } catch {}
        }, 2000);
        setTimeout(() => { if (pollRef.current) clearInterval(pollRef.current); setConnecting(false); }, 5 * 60 * 1000);
      } else {
        toast({ title: "Couldn't connect", description: data.message || "Something went wrong. Try again.", variant: "destructive" });
        setConnecting(false);
      }
    } catch {
      toast({ title: "Couldn't connect", description: "Check your connection and try again.", variant: "destructive" });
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

  if (connecting) {
    return (
      <Card>
        <CardContent className="py-6 px-4">
          <div className="text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#96BF48] mx-auto" />
            <div>
              <p className="text-sm font-semibold">Waiting for Shopify…</p>
              <p className="text-xs text-muted-foreground mt-1">
                A new tab opened. Click <span className="font-semibold">"Install"</span> on Shopify,
                then come back here.
              </p>
              <p className="text-[10px] text-muted-foreground mt-2">
                This page will update on its own.
              </p>
            </div>
            <button
              type="button"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              onClick={reset}
              data-testid="button-shopify-cancel"
            >
              Cancel
            </button>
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
        <div>
          <Input
            placeholder="your-store-name"
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
            className="text-sm h-9"
            data-testid="input-shopify-store"
            autoFocus
            onKeyDown={(e) => { if (e.key === "Enter" && storeName.trim()) handleConnect(); }}
          />
          <p className="text-[10px] text-muted-foreground mt-1">
            The name from <span className="font-medium">your-store</span>.myshopify.com
          </p>
        </div>
        <Button
          className="w-full bg-[#96BF48] hover:bg-[#7ea33d] text-white font-semibold"
          disabled={!storeName.trim()}
          onClick={handleConnect}
          data-testid="button-shopify-connect"
        >
          Connect to Shopify
        </Button>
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
