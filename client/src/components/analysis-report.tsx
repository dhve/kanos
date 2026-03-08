import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import type { Analysis, ShopifyProduct } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  TrendingUp, TrendingDown, Minus, Target, BarChart3, Lightbulb, Users,
  Activity, ShoppingBag, Heart, MapPin, Wallet, Zap, Tag, CheckCircle2, Sparkles,
  Search, Loader2, ArrowRight, DollarSign, Percent, ArrowUpRight, ArrowDownRight,
} from "lucide-react";
import { SiShopify } from "react-icons/si";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, BarChart, Bar, Cell,
} from "recharts";

interface AnalysisReportProps {
  analysis: Analysis;
}

export function AnalysisReport({ analysis }: AnalysisReportProps) {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [selectedProductTitle, setSelectedProductTitle] = useState("");
  const { toast } = useToast();

  const { data: shopifyStatus } = useQuery<{ connected: boolean; storeName?: string }>({
    queryKey: ["/api/shopify/status"],
  });

  const { data: shopifyProducts, isLoading: productsLoading } = useQuery<ShopifyProduct[]>({
    queryKey: ["/api/shopify/products", productSearch],
    queryFn: async () => {
      const url = productSearch
        ? `/api/shopify/products?search=${encodeURIComponent(productSearch)}`
        : "/api/shopify/products";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch products");
      return res.json();
    },
    enabled: showConfirmDialog && !!shopifyStatus?.connected,
  });

  const updatePriceMutation = useMutation({
    mutationFn: async () => {
      if (!selectedVariantId || !analysis.optimalPrice) throw new Error("Select a product first");
      const res = await apiRequest("POST", "/api/shopify/update-price", {
        variantId: selectedVariantId,
        price: analysis.optimalPrice.toFixed(2),
      });
      return res.json();
    },
    onSuccess: () => {
      setIsConfirmed(true);
      setShowConfirmDialog(false);
      toast({ title: "Price updated on Shopify", description: `${selectedProductTitle} is now $${analysis.optimalPrice?.toFixed(2)}` });
    },
    onError: (err: any) => {
      toast({ title: "Failed to update price", description: err.message, variant: "destructive" });
    },
  });

  const trendDir = analysis.demandSignals?.trendDirection;
  const priceDiff = analysis.optimalPrice && analysis.currentPrice
    ? ((analysis.optimalPrice - analysis.currentPrice) / analysis.currentPrice * 100)
    : null;
  const vsMarket = analysis.optimalPrice && analysis.marketAverage
    ? ((analysis.optimalPrice - analysis.marketAverage) / analysis.marketAverage * 100)
    : null;

  return (
    <div className="space-y-6">
      {/* Report header */}
      <div>
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          {analysis.businessType === "in_person" && (
            <Badge variant="outline" className="text-[10px] uppercase tracking-wide font-semibold border-orange-500/30 text-orange-600" data-testid="badge-business-type">
              <MapPin className="w-3 h-3 mr-1" />Local Business
            </Badge>
          )}
          {analysis.marketPosition && (
            <Badge variant="secondary" className="text-[10px] uppercase tracking-wide font-semibold" data-testid="badge-market-position">
              {analysis.marketPosition}
            </Badge>
          )}
          {analysis.productCategory && (
            <span className="text-xs text-muted-foreground" data-testid="text-product-category">
              {analysis.productCategory}
            </span>
          )}
        </div>
        <h1 className="text-2xl font-bold tracking-tight leading-tight" data-testid="text-report-title">
          {analysis.productName || analysis.productInput}
        </h1>
        {analysis.businessLocation && (
          <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5" data-testid="text-business-location">
            <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
            {analysis.businessLocation}
          </p>
        )}
      </div>

      {/* KPI Metrics Bar */}
      {analysis.optimalPrice && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KPICard
            label="Optimal Price"
            value={`$${analysis.optimalPrice.toFixed(2)}`}
            icon={<DollarSign className="w-3.5 h-3.5" />}
            accent="primary"
            testId="kpi-optimal-price"
            highlight
          />
          {analysis.currentPrice && (
            <KPICard
              label="Your Current"
              value={`$${analysis.currentPrice.toFixed(2)}`}
              icon={<Tag className="w-3.5 h-3.5" />}
              accent="muted"
              testId="kpi-current-price"
              sub={priceDiff !== null
                ? `${priceDiff > 0 ? "+" : ""}${priceDiff.toFixed(0)}% change`
                : undefined}
            />
          )}
          {analysis.marketAverage && (
            <KPICard
              label="Market Average"
              value={`$${analysis.marketAverage.toFixed(2)}`}
              icon={<BarChart3 className="w-3.5 h-3.5" />}
              accent="chart-3"
              testId="kpi-market-avg"
              sub={vsMarket !== null
                ? `You'd be ${vsMarket > 0 ? "+" : ""}${vsMarket.toFixed(0)}% vs avg`
                : undefined}
            />
          )}
          {analysis.demandSignals?.trendDirection && (
            <KPICard
              label="Market Trend"
              value={`${trendDir === "up" ? "↑" : trendDir === "down" ? "↓" : "→"} ${analysis.demandSignals.trendPercentage ?? ""}%`}
              icon={trendDir === "up"
                ? <TrendingUp className="w-3.5 h-3.5" />
                : trendDir === "down"
                ? <TrendingDown className="w-3.5 h-3.5" />
                : <Minus className="w-3.5 h-3.5" />}
              accent={trendDir === "up" ? "chart-2" : trendDir === "down" ? "destructive" : "muted"}
              testId="kpi-trend"
              sub={trendDir === "up" ? "Growing demand" : trendDir === "down" ? "Declining demand" : "Stable market"}
            />
          )}
        </div>
      )}

      {/* Price Recommendation Hero */}
      {analysis.optimalPrice && (
        <div className="rounded-2xl border bg-gradient-to-br from-primary/6 via-primary/3 to-transparent overflow-hidden">
          <div className="px-6 py-5 border-b border-primary/10">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-widest text-primary/80">AI Recommendation</p>
                </div>
                <p className="text-5xl font-bold tracking-tight text-foreground" data-testid="text-optimal-price">
                  ${analysis.optimalPrice.toFixed(2)}
                </p>
                <p className="text-sm text-muted-foreground mt-1">Recommended price point</p>
              </div>
              {(analysis.revenueImpact || analysis.profitImpact) && (
                <div className="flex gap-4">
                  {analysis.revenueImpact && (
                    <div className="text-center">
                      <div className={`flex items-center gap-1 justify-center ${analysis.revenueImpact.startsWith("+") ? "text-chart-2" : "text-muted-foreground"}`}>
                        {analysis.revenueImpact.startsWith("+")
                          ? <ArrowUpRight className="w-4 h-4" />
                          : <ArrowDownRight className="w-4 h-4" />}
                        <span className="text-xl font-bold" data-testid="text-revenue-impact">{analysis.revenueImpact}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">Revenue</p>
                    </div>
                  )}
                  {analysis.profitImpact && (
                    <div className="text-center">
                      <div className={`flex items-center gap-1 justify-center ${analysis.profitImpact.startsWith("+") ? "text-primary" : "text-muted-foreground"}`}>
                        {analysis.profitImpact.startsWith("+")
                          ? <ArrowUpRight className="w-4 h-4" />
                          : <ArrowDownRight className="w-4 h-4" />}
                        <span className="text-xl font-bold" data-testid="text-profit-impact">{analysis.profitImpact}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">Profit</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Summary inside the hero */}
          {analysis.summary && (
            <div className="px-6 py-4">
              <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-summary">{analysis.summary}</p>
            </div>
          )}
        </div>
      )}

      {/* Key Insight */}
      {analysis.keyInsight && (
        <div className="flex gap-3 p-4 rounded-xl bg-chart-4/5 border border-chart-4/15">
          <div className="w-8 h-8 rounded-lg bg-chart-4/12 flex items-center justify-center shrink-0 mt-0.5">
            <Lightbulb className="w-4 h-4 text-chart-4" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-chart-4 mb-1">Key Insight</p>
            <p className="text-sm leading-relaxed" data-testid="text-key-insight">{analysis.keyInsight}</p>
          </div>
        </div>
      )}

      {/* Recommended Action */}
      {analysis.recommendedAction && (
        <Card className="shadow-sm border-chart-2/20 bg-chart-2/3">
          <CardContent className="pt-5 pb-5">
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-chart-2/15 flex items-center justify-center shrink-0 mt-0.5">
                <ArrowRight className="w-4 h-4 text-chart-2" />
              </div>
              <div className="w-full">
                <p className="text-sm font-bold mb-2">Your Next Steps</p>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line" data-testid="text-recommended-action">
                  {analysis.recommendedAction}
                </p>
                <div className="mt-4 pt-3 border-t border-chart-2/15">
                  {isConfirmed ? (
                    <div className="flex items-center gap-2 text-sm text-chart-2 font-semibold" data-testid="text-confirmed-status">
                      <CheckCircle2 className="w-4 h-4" />
                      Price updated — {selectedProductTitle} is now ${analysis.optimalPrice?.toFixed(2)}.
                    </div>
                  ) : shopifyStatus?.connected ? (
                    <button
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#96BF48] hover:underline"
                      onClick={() => setShowConfirmDialog(true)}
                      data-testid="button-confirm-decision"
                    >
                      <SiShopify className="w-3.5 h-3.5" />
                      Apply this price on Shopify
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      <SiShopify className="w-3 h-3 inline mr-1" />
                      Link your Shopify store in the sidebar to push prices directly.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Profit simulation chart */}
      {analysis.priceSimulation && analysis.priceSimulation.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3 pt-5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                <Activity className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-sm font-bold">Profit Simulation</CardTitle>
                <p className="text-[11px] text-muted-foreground">Expected profit at every price point</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="h-56" data-testid="chart-profit-simulation">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analysis.priceSimulation} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.7} />
                  <XAxis dataKey="price" tickFormatter={(v) => `$${v}`} fontSize={10} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(v) => `$${v}`} fontSize={10} stroke="hsl(var(--muted-foreground))" width={44} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px", boxShadow: "var(--shadow-md)" }}
                    formatter={(value: number) => [`$${value.toFixed(2)}`, "Expected Profit"]}
                    labelFormatter={(label) => `Price: $${label}`}
                  />
                  {analysis.optimalPrice && (
                    <ReferenceLine
                      x={analysis.optimalPrice}
                      stroke="hsl(var(--chart-2))"
                      strokeDasharray="4 3"
                      strokeWidth={1.5}
                      label={{ value: "Optimal", position: "top", fontSize: 10, fill: "hsl(var(--chart-2))", fontWeight: 600 }}
                    />
                  )}
                  <Area type="monotone" dataKey="expectedProfit" stroke="hsl(var(--primary))" fill="url(#profitGradient)" strokeWidth={2} name="Expected Profit" dot={false} activeDot={{ r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Competitors */}
      {analysis.competitors && analysis.competitors.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3 pt-5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-chart-3/10 flex items-center justify-center">
                <Users className="w-3.5 h-3.5 text-chart-3" />
              </div>
              <div>
                <CardTitle className="text-sm font-bold">Competitor Prices</CardTitle>
                <p className="text-[11px] text-muted-foreground">{analysis.competitors.length} competitors found</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-4">
            <div style={{ height: Math.max(180, (analysis.competitors?.length || 0) * 52) }} data-testid="chart-competitors">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis.competitors} margin={{ top: 4, right: 16, left: 0, bottom: 4 }} layout="vertical" barSize={14}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} opacity={0.6} />
                  <XAxis type="number" tickFormatter={(v) => `$${v}`} fontSize={10} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    fontSize={10}
                    stroke="hsl(var(--muted-foreground))"
                    width={160}
                    interval={0}
                    tickLine={false}
                    axisLine={false}
                    tick={({ x, y, payload }: { x: number; y: number; payload: { value: string } }) => {
                      const name = payload.value;
                      const maxChars = 24;
                      const lines: string[] = [];
                      if (name.length <= maxChars) {
                        lines.push(name);
                      } else {
                        const words = name.split(" ");
                        let current = "";
                        for (const word of words) {
                          if ((current + " " + word).trim().length > maxChars && current) {
                            lines.push(current);
                            current = word;
                          } else {
                            current = (current + " " + word).trim();
                          }
                        }
                        if (current) lines.push(current);
                      }
                      return (
                        <text x={x - 4} y={y} textAnchor="end" fontSize={10} fill="hsl(var(--muted-foreground))">
                          {lines.map((line, i) => (
                            <tspan key={i} x={x - 4} dy={i === 0 ? -((lines.length - 1) * 6) : 13}>{line}</tspan>
                          ))}
                        </text>
                      );
                    }}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
                    formatter={(value: number) => [`$${value.toFixed(2)}`, "Price"]}
                  />
                  <Bar dataKey="price" radius={[0, 4, 4, 0]}>
                    {analysis.competitors.map((_, index) => (
                      <Cell key={index} fill={`hsl(var(--chart-${(index % 5) + 1}))`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="divide-y divide-border rounded-xl border overflow-hidden">
              {analysis.competitors.map((comp, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-2.5 bg-card" data-testid={`competitor-row-${i}`}>
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: `hsl(var(--chart-${(i % 5) + 1}))` }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate">{comp.name}</p>
                    {(comp.address || comp.distance) && (
                      <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{comp.address}{comp.distance ? ` · ${comp.distance}` : ""}</span>
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-0.5 shrink-0">
                    <span className="text-xs font-mono font-bold">${comp.price.toFixed(2)}</span>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {comp.rating && (
                        <span className="text-[10px] text-muted-foreground" data-testid={`competitor-rating-${i}`}>
                          ★ {comp.rating}
                        </span>
                      )}
                      {comp.reviewCount && (
                        <span className="text-[10px] text-muted-foreground" data-testid={`competitor-reviews-${i}`}>
                          {comp.reviewCount}
                        </span>
                      )}
                    </div>
                    {comp.discount && <Badge variant="secondary" className="text-[10px]">{comp.discount}</Badge>}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Local competitors */}
      {analysis.localCompetitors && analysis.localCompetitors.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3 pt-5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <MapPin className="w-3.5 h-3.5 text-orange-500" />
              </div>
              <div>
                <CardTitle className="text-sm font-bold">Nearby Competitors</CardTitle>
                {analysis.businessLocation && (
                  <p className="text-[11px] text-muted-foreground">Near {analysis.businessLocation}</p>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="divide-y divide-border rounded-xl border overflow-hidden">
              {analysis.localCompetitors.map((comp, i) => (
                <div key={i} className="flex items-start gap-3 px-4 py-3 bg-card" data-testid={`local-competitor-row-${i}`}>
                  <div className="w-7 h-7 rounded-lg bg-orange-500/8 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-[10px] font-bold text-orange-500">{i + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold">{comp.name}</p>
                    {comp.address && (
                      <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="w-2.5 h-2.5 shrink-0" />
                        {comp.address}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                      {comp.rating && <Badge variant="secondary" className="text-[10px]" data-testid={`local-competitor-rating-${i}`}>★ {comp.rating}</Badge>}
                      {comp.reviewCount && <Badge variant="secondary" className="text-[10px]" data-testid={`local-competitor-reviews-${i}`}>{comp.reviewCount}</Badge>}
                      {comp.type && <Badge variant="outline" className="text-[10px]">{comp.type}</Badge>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {comp.priceRange && <p className="text-xs font-mono font-bold">{comp.priceRange}</p>}
                    {comp.distance && <p className="text-[10px] text-muted-foreground mt-0.5">{comp.distance}</p>}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Demand signals */}
      {analysis.demandSignals && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3 pt-5">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-chart-2/10 flex items-center justify-center">
                  <Target className="w-3.5 h-3.5 text-chart-2" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold">Market Demand</CardTitle>
                  <p className="text-[11px] text-muted-foreground">Trend, seasonality & search volume</p>
                </div>
              </div>
              {analysis.demandSignals.trendDirection && (
                <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold ${
                  trendDir === "up" ? "bg-chart-2/10 text-chart-2" :
                  trendDir === "down" ? "bg-destructive/10 text-destructive" :
                  "bg-muted text-muted-foreground"
                }`}>
                  {trendDir === "up" ? <TrendingUp className="w-3 h-3" /> : trendDir === "down" ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                  {trendDir === "up" ? "+" : ""}{analysis.demandSignals.trendPercentage}%
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-3">
            <p className="text-sm text-muted-foreground leading-relaxed">{analysis.demandSignals.trend}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <SignalItem label="Seasonality" value={analysis.demandSignals.seasonality} />
              <SignalItem label="Search Volume" value={analysis.demandSignals.searchVolume} />
              <SignalItem label="Price Volatility" value={analysis.demandSignals.priceVolatility} />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Customer Persona */}
      {analysis.customerPersona && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3 pt-5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-chart-4/10 flex items-center justify-center">
                <ShoppingBag className="w-3.5 h-3.5 text-chart-4" />
              </div>
              <div>
                <CardTitle className="text-sm font-bold">Who's Buying This?</CardTitle>
                <p className="text-[11px] text-muted-foreground">Customer profile & price sensitivity</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-3">
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-customer-who">
              {analysis.customerPersona.who}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <PersonaItem icon={<Heart className="w-3.5 h-3.5 text-chart-5" />} label="Why they buy" value={analysis.customerPersona.whyTheyBuy} testId="text-persona-why" />
              <PersonaItem icon={<Zap className="w-3.5 h-3.5 text-chart-4" />} label="What matters most" value={analysis.customerPersona.whatTheyCareMost} testId="text-persona-cares" />
              <PersonaItem icon={<Wallet className="w-3.5 h-3.5 text-chart-2" />} label="Typical budget" value={analysis.customerPersona.typicalBudget} testId="text-persona-budget" />
              <PersonaItem icon={<MapPin className="w-3.5 h-3.5 text-chart-3" />} label="Where they shop" value={analysis.customerPersona.whereTheyShop} testId="text-persona-where" />
            </div>
            <Separator />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-muted-foreground">Age range:</span>
                <span className="font-semibold text-foreground">{analysis.customerPersona.ageRange}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-muted-foreground">Price sensitivity:</span>
                <span className={`font-bold px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wide ${
                  analysis.customerPersona.priceSensitivity === "low" ? "bg-chart-2/10 text-chart-2" :
                  analysis.customerPersona.priceSensitivity === "high" ? "bg-destructive/10 text-destructive" :
                  "bg-chart-4/10 text-chart-4"
                }`} data-testid="text-persona-sensitivity">
                  {analysis.customerPersona.priceSensitivity}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Internal data summary */}
      {analysis.internalDataSummary && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3 pt-5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center">
                <BarChart3 className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
              <div>
                <CardTitle className="text-sm font-bold">From Your Business Data</CardTitle>
                <p className="text-[11px] text-muted-foreground">Extracted from uploaded files</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line" data-testid="text-internal-data">
              {analysis.internalDataSummary}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Shopify dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={(open) => { setShowConfirmDialog(open); if (!open) { setSelectedVariantId(null); setProductSearch(""); } }}>
        <DialogContent className="max-w-lg" data-testid="dialog-confirm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <SiShopify className="w-5 h-5 text-[#96BF48]" />
              Update Price on Shopify
            </DialogTitle>
            <DialogDescription>
              Pick the product to set to <span className="font-bold text-foreground">${analysis.optimalPrice?.toFixed(2)}</span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search your Shopify products…"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="pl-9 text-sm"
                data-testid="input-shopify-product-search"
              />
            </div>

            <div className="max-h-64 overflow-y-auto rounded-xl border divide-y">
              {productsLoading ? (
                <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />Loading products…
                </div>
              ) : !shopifyProducts?.length ? (
                <div className="py-8 text-center text-sm text-muted-foreground">No products found</div>
              ) : (
                shopifyProducts.map((product) =>
                  product.variants.map((variant) => {
                    const isSelected = selectedVariantId === variant.id;
                    const label = product.variants.length > 1 ? `${product.title} — ${variant.title}` : product.title;
                    return (
                      <div
                        key={variant.id}
                        onClick={() => { setSelectedVariantId(variant.id); setSelectedProductTitle(label); }}
                        className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors ${isSelected ? "bg-primary/8" : "hover:bg-muted/50"}`}
                        data-testid={`shopify-product-${variant.id}`}
                      >
                        {product.image && <img src={product.image} alt="" className="w-8 h-8 rounded-lg object-cover shrink-0" />}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{label}</p>
                          {variant.sku && <p className="text-[10px] text-muted-foreground">SKU: {variant.sku}</p>}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-mono font-bold">${variant.price}</p>
                          <p className="text-[10px] text-chart-2 font-semibold">→ ${analysis.optimalPrice?.toFixed(2)}</p>
                        </div>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
                      </div>
                    );
                  })
                )
              )}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)} data-testid="button-cancel-confirm">Cancel</Button>
            <Button
              disabled={!selectedVariantId || updatePriceMutation.isPending}
              onClick={() => updatePriceMutation.mutate()}
              data-testid="button-apply-confirm"
            >
              {updatePriceMutation.isPending
                ? <><Loader2 className="w-4 h-4 animate-spin" />Updating…</>
                : <><Tag className="w-4 h-4" />Update to ${analysis.optimalPrice?.toFixed(2)}</>}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function KPICard({
  label, value, icon, accent, testId, sub, highlight,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  accent: "primary" | "chart-2" | "chart-3" | "chart-4" | "muted" | "destructive";
  testId: string;
  sub?: string;
  highlight?: boolean;
}) {
  const accentMap: Record<string, string> = {
    primary: "bg-primary/8 border-primary/15 [&_.icon-wrap]:bg-primary/12 [&_.icon-color]:text-primary [&_.val]:text-primary",
    "chart-2": "bg-chart-2/6 border-chart-2/15 [&_.icon-wrap]:bg-chart-2/12 [&_.icon-color]:text-chart-2 [&_.val]:text-chart-2",
    "chart-3": "bg-chart-3/6 border-chart-3/15 [&_.icon-wrap]:bg-chart-3/12 [&_.icon-color]:text-chart-3 [&_.val]:text-chart-3",
    "chart-4": "bg-chart-4/6 border-chart-4/15 [&_.icon-wrap]:bg-chart-4/12 [&_.icon-color]:text-chart-4 [&_.val]:text-chart-4",
    muted: "bg-card border-border [&_.icon-wrap]:bg-muted [&_.icon-color]:text-muted-foreground [&_.val]:text-foreground",
    destructive: "bg-destructive/5 border-destructive/15 [&_.icon-wrap]:bg-destructive/10 [&_.icon-color]:text-destructive [&_.val]:text-destructive",
  };

  return (
    <div className={`flex flex-col gap-2 p-3.5 rounded-xl border ${accentMap[accent]} ${highlight ? "ring-1 ring-primary/20" : ""}`} data-testid={testId}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</span>
        <div className="icon-wrap w-6 h-6 rounded-md flex items-center justify-center">
          <span className="icon-color">{icon}</span>
        </div>
      </div>
      <p className="val text-xl font-bold tracking-tight leading-none">{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground leading-none">{sub}</p>}
    </div>
  );
}

function PersonaItem({ icon, label, value, testId }: { icon: React.ReactNode; label: string; value: string; testId: string }) {
  return (
    <div className="flex gap-2.5 p-3 rounded-lg bg-muted/40 border border-transparent">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground mb-0.5">{label}</p>
        <p className="text-xs leading-relaxed" data-testid={testId}>{value}</p>
      </div>
    </div>
  );
}

function SignalItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-lg bg-muted/40 border border-transparent">
      <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground mb-1">{label}</p>
      <p className="text-xs leading-relaxed">{value}</p>
    </div>
  );
}
