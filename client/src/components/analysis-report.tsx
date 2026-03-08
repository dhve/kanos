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
  ChevronRight, Award, BookOpen, AlertCircle, Info,
} from "lucide-react";
import { SiShopify } from "react-icons/si";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, ComposedChart, Line, Legend,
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

  const strategyName = analysis.keyInsight?.startsWith("Strategy:")
    ? analysis.keyInsight.split(".")[0].replace("Strategy:", "").trim()
    : null;

  const allPrices = [
    ...(analysis.competitors?.map(c => c.price) || []),
    ...(analysis.currentPrice ? [analysis.currentPrice] : []),
    ...(analysis.optimalPrice ? [analysis.optimalPrice] : []),
    ...(analysis.marketAverage ? [analysis.marketAverage] : []),
  ];
  const priceMin = allPrices.length > 0 ? Math.min(...allPrices) : 0;
  const priceMax = allPrices.length > 0 ? Math.max(...allPrices) : 100;
  const priceRange = priceMax - priceMin || 1;
  const pricePos = (p: number) => Math.min(100, Math.max(0, ((p - priceMin) / priceRange) * 100));

  return (
    <div className="space-y-5">

      {/* ── Header ─────────────────────────────────────────── */}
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
          {strategyName && (
            <Badge className="text-[10px] uppercase tracking-wide font-semibold bg-primary/10 text-primary border-primary/20 hover:bg-primary/15">
              <Award className="w-2.5 h-2.5 mr-1" />{strategyName}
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

      {/* ── Recommendation Hero ────────────────────────────── */}
      {analysis.optimalPrice && (
        <div className="rounded-2xl border bg-gradient-to-br from-primary/8 via-primary/3 to-transparent overflow-hidden">
          <div className="px-6 py-5">
            <div className="flex items-start justify-between flex-wrap gap-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-primary/70 mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3" />AI Recommendation
                </p>
                <p className="text-5xl font-bold tracking-tight tabular-nums" data-testid="text-optimal-price">
                  ${analysis.optimalPrice.toFixed(2)}
                </p>
                {analysis.currentPrice && priceDiff !== null && (
                  <p className={`text-sm font-semibold mt-1 flex items-center gap-1 ${priceDiff >= 0 ? "text-chart-2" : "text-destructive"}`}>
                    {priceDiff >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                    {priceDiff > 0 ? "+" : ""}{priceDiff.toFixed(1)}% from your current ${analysis.currentPrice.toFixed(2)}
                  </p>
                )}
              </div>

              <div className="flex gap-5">
                {analysis.revenueImpact && (
                  <div className="text-center min-w-[64px]">
                    <p className={`text-2xl font-bold tabular-nums ${analysis.revenueImpact.startsWith("+") ? "text-chart-2" : "text-muted-foreground"}`} data-testid="text-revenue-impact">
                      {analysis.revenueImpact}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide font-medium">Revenue</p>
                  </div>
                )}
                {analysis.profitImpact && (
                  <div className="text-center min-w-[64px]">
                    <p className={`text-2xl font-bold tabular-nums ${analysis.profitImpact.startsWith("+") ? "text-primary" : "text-muted-foreground"}`} data-testid="text-profit-impact">
                      {analysis.profitImpact}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide font-medium">Profit</p>
                  </div>
                )}
                {analysis.marketAverage && (
                  <div className="text-center min-w-[64px]">
                    <p className="text-2xl font-bold tabular-nums text-foreground">
                      ${analysis.marketAverage.toFixed(0)}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide font-medium">Mkt Avg</p>
                  </div>
                )}
              </div>
            </div>

            {analysis.summary && (
              <>
                <Separator className="my-4 opacity-30" />
                <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-summary">{analysis.summary}</p>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Price Positioning Spectrum ─────────────────────── */}
      {analysis.optimalPrice && allPrices.length >= 2 && (
        <Card className="shadow-sm" data-testid="card-price-spectrum">
          <CardHeader className="pb-2 pt-5">
            <SectionTitle icon={<BarChart3 className="w-3.5 h-3.5 text-primary" />} color="primary" title="Price Positioning" sub="Where you stand across the competitive landscape" />
          </CardHeader>
          <CardContent className="pt-2 pb-5">
            <div className="relative mt-2 mb-1">
              <div className="h-2 rounded-full bg-muted relative overflow-visible" data-testid="chart-price-spectrum">
                <div
                  className="absolute inset-y-0 rounded-full bg-gradient-to-r from-chart-2/30 to-primary/30"
                  style={{
                    left: `${Math.min(
                      analysis.currentPrice ? pricePos(analysis.currentPrice) : pricePos(analysis.optimalPrice),
                      pricePos(analysis.optimalPrice)
                    )}%`,
                    right: `${100 - Math.max(
                      analysis.currentPrice ? pricePos(analysis.currentPrice) : pricePos(analysis.optimalPrice),
                      pricePos(analysis.optimalPrice)
                    )}%`,
                  }}
                />
                {analysis.competitors?.map((c, i) => (
                  <div key={i} className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-muted-foreground/40 border border-background" style={{ left: `${pricePos(c.price)}%` }} />
                ))}
                {analysis.marketAverage && (
                  <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col items-center" style={{ left: `${pricePos(analysis.marketAverage)}%` }}>
                    <div className="w-0.5 h-4 bg-chart-3/50 -mt-1" />
                    <span className="text-[9px] text-chart-3 font-semibold mt-0.5 whitespace-nowrap">Mkt avg</span>
                  </div>
                )}
                {analysis.currentPrice && (
                  <div className="absolute top-0 -translate-x-1/2 flex flex-col items-center -mt-5" style={{ left: `${pricePos(analysis.currentPrice)}%` }}>
                    <span className="text-[9px] text-muted-foreground font-semibold whitespace-nowrap">Now ${analysis.currentPrice.toFixed(0)}</span>
                    <div className="w-2.5 h-2.5 rounded-full bg-muted-foreground border-2 border-background mt-1" />
                  </div>
                )}
                <div className="absolute top-0 -translate-x-1/2 flex flex-col items-center -mt-5" style={{ left: `${pricePos(analysis.optimalPrice)}%` }}>
                  <span className="text-[9px] text-primary font-bold whitespace-nowrap">Best ${analysis.optimalPrice.toFixed(0)}</span>
                  <div className="w-3 h-3 rounded-full bg-primary border-2 border-background mt-1 shadow-sm" />
                </div>
              </div>
              <div className="flex justify-between mt-3 text-[10px] text-muted-foreground">
                <span>${priceMin.toFixed(0)} low</span>
                <span>${priceMax.toFixed(0)} high</span>
              </div>
            </div>

            {analysis.competitors && analysis.competitors.length > 0 && (
              <div className="mt-4 space-y-1.5">
                {analysis.competitors.map((comp, i) => {
                  const delta = analysis.marketAverage ? ((comp.price - analysis.marketAverage) / analysis.marketAverage * 100) : null;
                  const vsOptimal = ((comp.price - analysis.optimalPrice!) / analysis.optimalPrice! * 100);
                  return (
                    <div key={i} className="flex items-center gap-3 text-xs" data-testid={`competitor-row-${i}`}>
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: `hsl(var(--chart-${(i % 5) + 1}))` }} />
                      <span className="flex-1 truncate text-muted-foreground">{comp.name}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        {comp.rating && (
                          <span className="text-[10px] text-muted-foreground" data-testid={`competitor-rating-${i}`}>★ {comp.rating}</span>
                        )}
                        <span className="font-mono font-bold w-14 text-right">${comp.price.toFixed(2)}</span>
                        {vsOptimal !== null && (
                          <span className={`text-[10px] font-semibold w-14 text-right ${vsOptimal < 0 ? "text-chart-2" : vsOptimal > 0 ? "text-destructive" : "text-muted-foreground"}`}>
                            {vsOptimal > 0 ? "+" : ""}{vsOptimal.toFixed(0)}% vs you
                          </span>
                        )}
                        {comp.discount && <Badge variant="secondary" className="text-[9px] px-1 py-0">{comp.discount}</Badge>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Strategic Insight ─────────────────────────────── */}
      {analysis.keyInsight && (
        <div className="rounded-xl border bg-card overflow-hidden" data-testid="card-key-insight">
          <div className="flex gap-0">
            <div className="w-1 bg-primary shrink-0 rounded-l-xl" />
            <div className="flex gap-3 px-4 py-4">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                <Lightbulb className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-primary mb-1">Pricing Strategy Rationale</p>
                <p className="text-sm leading-relaxed" data-testid="text-key-insight">{analysis.keyInsight}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Recommended Actions ────────────────────────────── */}
      {analysis.recommendedAction && (
        <Card className="shadow-sm">
          <CardHeader className="pb-2 pt-5">
            <SectionTitle icon={<ChevronRight className="w-3.5 h-3.5 text-chart-2" />} color="chart-2" title="Action Plan" sub="Your prioritized next steps" />
          </CardHeader>
          <CardContent className="pt-0 pb-5">
            <div className="space-y-2" data-testid="text-recommended-action">
              {analysis.recommendedAction.split("\n").filter(Boolean).map((line, i) => {
                const isStep = /^\d+[\).]/.test(line.trim());
                return (
                  <div key={i} className={`flex gap-2.5 ${isStep ? "" : "pl-1"}`}>
                    {isStep ? (
                      <span className="w-5 h-5 rounded-md bg-chart-2/12 text-chart-2 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {line.trim().match(/^(\d+)/)?.[1]}
                      </span>
                    ) : (
                      <span className="w-1 rounded-full bg-border shrink-0 mt-2 mb-2" />
                    )}
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {isStep ? line.trim().replace(/^\d+[\).]\s*/, "") : line}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t">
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
          </CardContent>
        </Card>
      )}

      {/* ── Revenue & Profit Simulation ───────────────────── */}
      {analysis.priceSimulation && analysis.priceSimulation.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader className="pb-2 pt-5">
            <SectionTitle icon={<Activity className="w-3.5 h-3.5 text-primary" />} color="primary" title="Revenue & Profit Curves" sub="Tradeoff at every price point — optimal is where profit peaks" />
          </CardHeader>
          <CardContent className="pt-2">
            <div className="h-60" data-testid="chart-profit-simulation">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={analysis.priceSimulation} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-3))" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="hsl(var(--chart-3))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.6} />
                  <XAxis dataKey="price" tickFormatter={(v) => `$${v}`} fontSize={10} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                  <YAxis yAxisId="left" tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} fontSize={10} stroke="hsl(var(--muted-foreground))" width={36} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="right" orientation="right" tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} fontSize={10} stroke="hsl(var(--muted-foreground))" width={36} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px", boxShadow: "0 4px 16px rgba(0,0,0,0.1)" }}
                    formatter={(value: number, name: string) => [`$${value.toLocaleString()}`, name === "expectedRevenue" ? "Revenue" : "Profit"]}
                    labelFormatter={(label) => `Price: $${label}`}
                  />
                  <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} formatter={(v) => v === "expectedRevenue" ? "Revenue" : "Profit"} />
                  {analysis.optimalPrice && (
                    <ReferenceLine
                      yAxisId="left"
                      x={analysis.optimalPrice}
                      stroke="hsl(var(--primary))"
                      strokeDasharray="4 3"
                      strokeWidth={1.5}
                      label={{ value: "Optimal", position: "top", fontSize: 10, fill: "hsl(var(--primary))", fontWeight: 700 }}
                    />
                  )}
                  <Area yAxisId="right" type="monotone" dataKey="expectedRevenue" stroke="hsl(var(--chart-3))" fill="url(#revenueGradient)" strokeWidth={1.5} dot={false} activeDot={{ r: 3 }} />
                  <Line yAxisId="left" type="monotone" dataKey="expectedProfit" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(() => {
                const peak = analysis.priceSimulation.reduce((best, pt) => pt.expectedProfit > best.expectedProfit ? pt : best);
                const current = analysis.currentPrice ? analysis.priceSimulation.find(pt => Math.abs(pt.price - analysis.currentPrice!) < 1) : null;
                return (
                  <>
                    <StatPill label="Peak profit at" value={`$${peak.price}`} color="primary" />
                    <StatPill label="Max profit" value={`$${peak.expectedProfit.toLocaleString()}`} color="chart-2" />
                    {current && <StatPill label="Current profit" value={`$${current.expectedProfit.toLocaleString()}`} color="muted" />}
                  </>
                );
              })()}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Market Demand ─────────────────────────────────── */}
      {analysis.demandSignals && (
        <Card className="shadow-sm">
          <CardHeader className="pb-2 pt-5">
            <div className="flex items-center justify-between gap-2.5">
              <SectionTitle icon={<Target className="w-3.5 h-3.5 text-chart-2" />} color="chart-2" title="Market Demand" sub="Trend, seasonality & search volume signals" />
              {analysis.demandSignals.trendDirection && (
                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  trendDir === "up" ? "bg-chart-2/8 text-chart-2 border-chart-2/15" :
                  trendDir === "down" ? "bg-destructive/8 text-destructive border-destructive/15" :
                  "bg-muted text-muted-foreground border-border"
                }`}>
                  {trendDir === "up" ? <TrendingUp className="w-3.5 h-3.5" /> : trendDir === "down" ? <TrendingDown className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                  {trendDir === "up" ? "+" : ""}{analysis.demandSignals.trendPercentage}% growth
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-0 pb-5 space-y-4">
            <p className="text-sm text-muted-foreground leading-relaxed">{analysis.demandSignals.trend}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <DemandPill label="Seasonality" value={analysis.demandSignals.seasonality} icon={<Activity className="w-3 h-3" />} />
              <DemandPill label="Search Volume" value={analysis.demandSignals.searchVolume} icon={<BarChart3 className="w-3 h-3" />} />
              <DemandPill label="Price Volatility" value={analysis.demandSignals.priceVolatility} icon={<Percent className="w-3 h-3" />} />
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Nearby Competitors ────────────────────────────── */}
      {analysis.localCompetitors && analysis.localCompetitors.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader className="pb-2 pt-5">
            <SectionTitle icon={<MapPin className="w-3.5 h-3.5 text-orange-500" />} color="orange-500" title="Nearby Competitors" sub={analysis.businessLocation ? `Local market near ${analysis.businessLocation}` : "Local market intelligence"} />
          </CardHeader>
          <CardContent className="pt-0 pb-5">
            <div className="divide-y divide-border rounded-xl border overflow-hidden">
              {analysis.localCompetitors.map((comp, i) => (
                <div key={i} className="flex items-start gap-3 px-4 py-3 bg-card" data-testid={`local-competitor-row-${i}`}>
                  <div className="w-6 h-6 rounded-md bg-orange-500/8 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-[10px] font-bold text-orange-500">{i + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold">{comp.name}</p>
                    {comp.address && (
                      <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="w-2.5 h-2.5 shrink-0" />{comp.address}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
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

      {/* ── Customer Profile ──────────────────────────────── */}
      {analysis.customerPersona && (
        <Card className="shadow-sm">
          <CardHeader className="pb-2 pt-5">
            <SectionTitle icon={<Users className="w-3.5 h-3.5 text-chart-4" />} color="chart-4" title="Customer Profile" sub="Who buys this and what drives their decision" />
          </CardHeader>
          <CardContent className="pt-0 pb-5 space-y-4">
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-customer-who">
              {analysis.customerPersona.who}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <PersonaItem icon={<Heart className="w-3.5 h-3.5 text-chart-5" />} label="Why they buy" value={analysis.customerPersona.whyTheyBuy} testId="text-persona-why" />
              <PersonaItem icon={<Zap className="w-3.5 h-3.5 text-chart-4" />} label="What matters most" value={analysis.customerPersona.whatTheyCareMost} testId="text-persona-cares" />
              <PersonaItem icon={<Wallet className="w-3.5 h-3.5 text-chart-2" />} label="Typical budget" value={analysis.customerPersona.typicalBudget} testId="text-persona-budget" />
              <PersonaItem icon={<ShoppingBag className="w-3.5 h-3.5 text-chart-3" />} label="Where they shop" value={analysis.customerPersona.whereTheyShop} testId="text-persona-where" />
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 border-t">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-muted-foreground">Age range:</span>
                <span className="font-semibold">{analysis.customerPersona.ageRange}</span>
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

      {/* ── Internal Data ─────────────────────────────────── */}
      {analysis.internalDataSummary && (
        <Card className="shadow-sm">
          <CardHeader className="pb-2 pt-5">
            <SectionTitle icon={<BookOpen className="w-3.5 h-3.5 text-muted-foreground" />} color="muted" title="From Your Business Data" sub="Extracted from uploaded files" />
          </CardHeader>
          <CardContent className="pt-0 pb-5">
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line" data-testid="text-internal-data">
              {analysis.internalDataSummary}
            </p>
          </CardContent>
        </Card>
      )}

      {/* ── Shopify Dialog ────────────────────────────────── */}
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

function SectionTitle({ icon, color, title, sub }: { icon: React.ReactNode; color: string; title: string; sub?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center`} style={{ backgroundColor: `hsl(var(--${color}) / 0.1)` }}>
        {icon}
      </div>
      <div>
        <CardTitle className="text-sm font-bold">{title}</CardTitle>
        {sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}

function StatPill({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-lg bg-muted/50 border px-3 py-2 text-center">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className={`text-sm font-bold mt-0.5`} style={{ color: `hsl(var(--${color}))` }}>{value}</p>
    </div>
  );
}

function DemandPill({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-muted/40 border px-3 py-2.5">
      <div className="flex items-center gap-1.5 mb-1 text-muted-foreground">
        {icon}
        <span className="text-[10px] font-semibold uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-xs leading-snug text-foreground/80">{value}</p>
    </div>
  );
}

function PersonaItem({ icon, label, value, testId }: { icon: React.ReactNode; label: string; value: string; testId: string }) {
  return (
    <div className="flex gap-2.5 p-3 rounded-lg bg-muted/30 border">
      <div className="shrink-0 mt-0.5">{icon}</div>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-0.5">{label}</p>
        <p className="text-xs leading-relaxed" data-testid={testId}>{value}</p>
      </div>
    </div>
  );
}
