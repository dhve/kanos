import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Unlink, Loader2, Copy, Check, ExternalLink } from "lucide-react";
import { SiShopify } from "react-icons/si";

const KANOS_URL = "https://e261ab9a-7d69-4b38-90b3-491337994b26-00-1296bscbi110u.kirk.replit.dev";
const CALLBACK_URL = `${KANOS_URL}/api/shopify/callback`;

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <p className="text-[10px] text-muted-foreground mb-0.5">{label}</p>
      <button
        onClick={() => { navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
        className="flex items-center gap-1.5 bg-muted hover:bg-muted/80 rounded px-2 py-1.5 w-full text-left transition-colors group"
      >
        <code className="text-[10px] flex-1 break-all text-foreground leading-tight">{value}</code>
        {copied ? <Check className="w-3 h-3 text-green-500 shrink-0" /> : <Copy className="w-3 h-3 text-muted-foreground shrink-0" />}
      </button>
    </div>
  );
}

export function ShopifyConnect() {
  const [storeName, setStoreName] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [showSetup, setShowSetup] = useState(true);
  const { toast } = useToast();
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: status, isLoading } = useQuery<{
    connected: boolean;
    storeName?: string;
    oauthAvailable?: boolean;
  }>({ queryKey: ["/api/shopify/status"] });

  useEffect(() => {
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
    setShowSetup(true);
    if (pollRef.current) clearInterval(pollRef.current);
  };

  const cleanStore = storeName.trim()
    .replace(/^https?:\/\//, "")
    .replace(/\.myshopify\.com.*$/, "")
    .replace(/\/$/, "");

  const handleConnect = async () => {
    if (!cleanStore) return;
    setConnecting(true);
    try {
      const res = await fetch(`/api/shopify/auth?shop=${encodeURIComponent(cleanStore)}`);
      const data = await res.json();
      if (data.authUrl) {
        window.open(data.authUrl, "_blank", "noopener,noreferrer");
        pollRef.current = setInterval(async () => {
          try {
            const s = await fetch("/api/shopify/status");
            const d = await s.json();
            if (d.connected) {
              clearInterval(pollRef.current!);
              queryClient.invalidateQueries({ queryKey: ["/api/shopify/status"] });
              reset();
              toast({ title: "Shopify connected!", description: "Your store is linked." });
            }
          } catch {}
        }, 2000);
        setTimeout(() => { if (pollRef.current) clearInterval(pollRef.current); setConnecting(false); }, 5 * 60 * 1000);
      } else {
        toast({ title: "Couldn't connect", description: data.message, variant: "destructive" });
        setConnecting(false);
      }
    } catch {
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

  if (connecting) {
    return (
      <Card>
        <CardContent className="py-6 px-4 text-center space-y-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#96BF48] mx-auto" />
          <div>
            <p className="text-sm font-semibold">Waiting for Shopify…</p>
            <p className="text-xs text-muted-foreground mt-1">A tab opened. Click <strong>Install</strong>, then come back here.</p>
          </div>
          <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={reset}>Cancel</button>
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

        {/* One-time setup panel */}
        <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-2.5 space-y-2">
          <button
            type="button"
            className="flex items-center justify-between w-full text-left"
            onClick={() => setShowSetup(s => !s)}
          >
            <span className="text-[11px] font-semibold text-amber-900 dark:text-amber-200">
              ⚡ One-time setup needed first
            </span>
            <span className="text-[10px] text-amber-600">{showSetup ? "hide" : "show"}</span>
          </button>

          {showSetup && (
            <div className="space-y-2.5 pt-1 border-t border-amber-200 dark:border-amber-700">
              <p className="text-[10px] text-amber-800 dark:text-amber-300 leading-snug">
                In your Shopify Dev Dashboard, go to{" "}
                <a
                  href="https://partners.shopify.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold inline-flex items-center gap-0.5"
                >
                  Shopify Partners <ExternalLink className="w-2.5 h-2.5" />
                </a>
                {" → App distribution → "}<strong>Build apps in Dev Dashboard</strong>
                {" → click your app → "}
                <strong>Versions</strong>
                {" → click the version → scroll down to "}
                <strong>URLs</strong>.
              </p>
              <p className="text-[10px] text-amber-800 dark:text-amber-300 font-semibold">Copy and paste these two values:</p>
              <CopyRow label="App URL" value={KANOS_URL} />
              <CopyRow label="Allowed redirection URL(s)" value={CALLBACK_URL} />
              <p className="text-[10px] text-amber-700 dark:text-amber-400">Click <strong>Save</strong>, then come back and connect.</p>
            </div>
          )}
        </div>

        <div>
          <Input
            placeholder="your-store-name"
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
            className="text-sm h-9"
            autoFocus
            data-testid="input-shopify-store"
            onKeyDown={(e) => { if (e.key === "Enter" && cleanStore) handleConnect(); }}
          />
          <p className="text-[10px] text-muted-foreground mt-1">
            The name from <span className="font-medium">your-store</span>.myshopify.com
          </p>
        </div>

        <Button
          className="w-full bg-[#96BF48] hover:bg-[#7ea33d] text-white font-semibold"
          disabled={!cleanStore}
          onClick={handleConnect}
          data-testid="button-shopify-connect"
        >
          Connect to Shopify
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
