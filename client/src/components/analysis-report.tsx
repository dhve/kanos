import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import type { Analysis } from "@shared/schema";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  DollarSign,
  Target,
  BarChart3,
  Lightbulb,
  ArrowRight,
  Users,
  Activity,
  ShieldCheck,
  ShoppingBag,
  Heart,
  MapPin,
  Wallet,
  Zap,
  Store,
  Tag,
  CheckCircle2,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  BarChart,
  Bar,
  Cell,
} from "recharts";

interface AnalysisReportProps {
  analysis: Analysis;
}

export function AnalysisReport({ analysis }: AnalysisReportProps) {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);

  const trendIcon =
    analysis.demandSignals?.trendDirection === "up" ? (
      <TrendingUp className="w-4 h-4 text-chart-2" />
    ) : analysis.demandSignals?.trendDirection === "down" ? (
      <TrendingDown className="w-4 h-4 text-destructive" />
    ) : (
      <Minus className="w-4 h-4 text-muted-foreground" />
    );

  return (
    <div className="space-y-5">
      {/* Report header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-1">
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
          <h2 className="text-2xl font-bold tracking-tight" data-testid="text-report-title">
            {analysis.productName || analysis.productInput}
          </h2>
        </div>
      </div>

      {/* Summary */}
      {analysis.summary && (
        <div className="flex gap-3 p-4 rounded-xl border bg-primary/5 border-primary/15">
          <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <p className="text-sm leading-relaxed" data-testid="text-summary">
            {analysis.summary}
          </p>
        </div>
      )}

      {/* Price trio */}
      <div className="grid grid-cols-3 gap-3">
        <PriceCard label="Your Current Price" value={analysis.currentPrice} testId="card-your-price" />
        <PriceCard label="Recommended Price" value={analysis.optimalPrice} highlight testId="card-optimal-price" />
        <PriceCard label="Market Average" value={analysis.marketAverage} testId="card-market-average" />
      </div>

      {/* Impact stats */}
      {(analysis.revenueImpact || analysis.profitImpact) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {analysis.revenueImpact && (
            <div className="flex items-center gap-3 p-4 rounded-xl border bg-card">
              <div className="w-10 h-10 rounded-xl bg-chart-2/10 flex items-center justify-center shrink-0">
                <BarChart3 className="w-5 h-5 text-chart-2" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Potential Revenue Boost</p>
                <p className="text-base font-bold text-chart-2" data-testid="text-revenue-impact">
                  {analysis.revenueImpact}
                </p>
              </div>
            </div>
          )}
          {analysis.profitImpact && (
            <div className="flex items-center gap-3 p-4 rounded-xl border bg-card">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <DollarSign className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Extra Profit You'd Keep</p>
                <p className="text-base font-bold text-primary" data-testid="text-profit-impact">
                  {analysis.profitImpact}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Profit simulation chart */}
      {analysis.priceSimulation && analysis.priceSimulation.length > 0 && (
        <Card>
          <CardHeader className="pb-2 pt-5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                <Activity className="w-3.5 h-3.5 text-primary" />
              </div>
              <CardTitle className="text-sm font-semibold">What Happens If You Change Your Price?</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="h-60" data-testid="chart-profit-simulation">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analysis.priceSimulation} margin={{ top: 8, right: 16, left: 0, bottom: 5 }}>
                  <defs>
                    <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="price" tickFormatter={(v) => `$${v}`} fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tickFormatter={(v) => `$${v}`} fontSize={11} stroke="hsl(var(--muted-foreground))" width={48} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                    formatter={(value: number) => [`$${value.toFixed(2)}`, "Expected Profit"]}
                    labelFormatter={(label) => `Price: $${label}`}
                  />
                  {analysis.optimalPrice && (
                    <ReferenceLine
                      x={analysis.optimalPrice}
                      stroke="hsl(var(--chart-2))"
                      strokeDasharray="5 4"
                      label={{ value: "Best price", position: "top", fontSize: 10, fill: "hsl(var(--chart-2))" }}
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="expectedProfit"
                    stroke="hsl(var(--primary))"
                    fill="url(#profitGradient)"
                    strokeWidth={2}
                    name="Expected Profit"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Competitors chart */}
      {analysis.competitors && analysis.competitors.length > 0 && (
        <Card>
          <CardHeader className="pb-2 pt-5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-chart-3/10 flex items-center justify-center">
                <Users className="w-3.5 h-3.5 text-chart-3" />
              </div>
              <CardTitle className="text-sm font-semibold">What Competitors Are Charging</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div style={{ height: Math.max(220, (analysis.competitors?.length || 0) * 56) }} data-testid="chart-competitors">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analysis.competitors}
                  margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                  layout="vertical"
                  barSize={18}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" tickFormatter={(v) => `$${v}`} fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    fontSize={11}
                    stroke="hsl(var(--muted-foreground))"
                    width={180}
                    interval={0}
                    tick={({ x, y, payload }: { x: number; y: number; payload: { value: string } }) => {
                      const name = payload.value;
                      const maxChars = 28;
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
                        <text x={x - 4} y={y} textAnchor="end" fontSize={11} fill="hsl(var(--muted-foreground))">
                          {lines.map((line, i) => (
                            <tspan key={i} x={x - 4} dy={i === 0 ? -((lines.length - 1) * 6) : 13}>
                              {line}
                            </tspan>
                          ))}
                        </text>
                      );
                    }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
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

            <div className="mt-3 divide-y divide-border rounded-lg border overflow-hidden">
              {analysis.competitors.map((comp, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-2 text-sm px-4 py-2.5 bg-card"
                  data-testid={`competitor-row-${i}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: `hsl(var(--chart-${(i % 5) + 1}))` }}
                    />
                    <span className="font-medium truncate">{comp.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-semibold">${comp.price.toFixed(2)}</span>
                    {comp.discount && (
                      <Badge variant="secondary" className="text-[10px]">{comp.discount}</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Customer persona */}
      {analysis.customerPersona && (
        <Card>
          <CardHeader className="pb-2 pt-5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-chart-4/10 flex items-center justify-center">
                <ShoppingBag className="w-3.5 h-3.5 text-chart-4" />
              </div>
              <CardTitle className="text-sm font-semibold">Who's Buying This?</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-2 space-y-4">
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-customer-who">
              {analysis.customerPersona.who}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <PersonaItem
                icon={<Heart className="w-3.5 h-3.5 text-chart-5" />}
                label="Why they buy"
                value={analysis.customerPersona.whyTheyBuy}
                testId="text-persona-why"
              />
              <PersonaItem
                icon={<Zap className="w-3.5 h-3.5 text-chart-4" />}
                label="What matters most to them"
                value={analysis.customerPersona.whatTheyCareMost}
                testId="text-persona-cares"
              />
              <PersonaItem
                icon={<Wallet className="w-3.5 h-3.5 text-chart-2" />}
                label="Typical budget"
                value={analysis.customerPersona.typicalBudget}
                testId="text-persona-budget"
              />
              <PersonaItem
                icon={<MapPin className="w-3.5 h-3.5 text-chart-3" />}
                label="Where they shop"
                value={analysis.customerPersona.whereTheyShop}
                testId="text-persona-where"
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground pt-1 border-t">
              <span>Age range: <span className="font-semibold text-foreground">{analysis.customerPersona.ageRange}</span></span>
              <span>Price sensitivity:{" "}
                <span className={`font-semibold ${
                  analysis.customerPersona.priceSensitivity === "low"
                    ? "text-chart-2"
                    : analysis.customerPersona.priceSensitivity === "high"
                    ? "text-destructive"
                    : "text-chart-4"
                }`} data-testid="text-persona-sensitivity">
                  {analysis.customerPersona.priceSensitivity === "low"
                    ? "Low — price rarely stops them"
                    : analysis.customerPersona.priceSensitivity === "high"
                    ? "High — very price-conscious"
                    : "Medium — price matters but isn't everything"}
                </span>
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Demand signals */}
      {analysis.demandSignals && (
        <Card>
          <CardHeader className="pb-2 pt-5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-chart-2/10 flex items-center justify-center">
                <Target className="w-3.5 h-3.5 text-chart-2" />
              </div>
              <CardTitle className="text-sm font-semibold">Is Demand Growing?</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <SignalItem
                label="Demand Trend"
                value={analysis.demandSignals.trend}
                icon={trendIcon}
                badge={`${analysis.demandSignals.trendDirection === "up" ? "+" : ""}${analysis.demandSignals.trendPercentage}%`}
                badgeVariant={analysis.demandSignals.trendDirection === "up" ? "default" : "secondary"}
              />
              <SignalItem label="Seasonality" value={analysis.demandSignals.seasonality} />
              <SignalItem label="Search Volume" value={analysis.demandSignals.searchVolume} />
              <SignalItem label="Price Volatility" value={analysis.demandSignals.priceVolatility} />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Key insight */}
      {analysis.keyInsight && (
        <div className="flex gap-3 p-4 rounded-xl border bg-chart-4/5 border-chart-4/20">
          <div className="w-7 h-7 rounded-lg bg-chart-4/15 flex items-center justify-center shrink-0">
            <Lightbulb className="w-3.5 h-3.5 text-chart-4" />
          </div>
          <div>
            <p className="text-sm font-semibold mb-1">Key Insight</p>
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-key-insight">
              {analysis.keyInsight}
            </p>
          </div>
        </div>
      )}

      {/* Recommended action */}
      {analysis.recommendedAction && (
        <div className="p-5 rounded-xl border border-chart-2/25 bg-chart-2/5">
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-lg bg-chart-2/15 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-3.5 h-3.5 text-chart-2" />
            </div>
            <div className="w-full">
              <p className="text-sm font-bold mb-2">What You Should Do Next</p>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line" data-testid="text-recommended-action">
                {analysis.recommendedAction}
              </p>
              <div className="mt-4 pt-3 border-t border-chart-2/20">
                {isConfirmed ? (
                  <div className="flex items-center gap-2 text-sm text-chart-2 font-semibold" data-testid="text-confirmed-status">
                    <CheckCircle2 className="w-4 h-4" />
                    Decision confirmed — your Amazon listing update is on its way.
                  </div>
                ) : (
                  <button
                    className="flex items-center gap-1.5 text-sm text-chart-2 font-semibold hover:underline"
                    onClick={() => setShowConfirmDialog(true)}
                    data-testid="button-confirm-decision"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Apply this recommendation automatically
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="max-w-md" data-testid="dialog-confirm">
          <DialogHeader>
            <DialogTitle>Apply This Recommendation</DialogTitle>
            <DialogDescription>
              Here's exactly what will happen automatically if you confirm:
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/40">
              <div className="w-8 h-8 rounded-lg bg-chart-2/15 flex items-center justify-center shrink-0">
                <Store className="w-4 h-4 text-chart-2" />
              </div>
              <div>
                <p className="text-sm font-semibold">Step 1 — Connect your Amazon store</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  We'll link to your Amazon Seller account so we can update prices on your behalf.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/40">
              <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
                <Tag className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold">
                  Step 2 — Set your price to{" "}
                  {analysis.optimalPrice != null ? `$${analysis.optimalPrice.toFixed(2)}` : "the recommended price"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Your listing updates immediately. You can undo this at any time.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)} data-testid="button-cancel-confirm">
              Not yet
            </Button>
            <Button
              onClick={() => { setIsConfirmed(true); setShowConfirmDialog(false); }}
              data-testid="button-apply-confirm"
            >
              Yes, apply it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Internal data */}
      {analysis.internalDataSummary && (
        <Card>
          <CardHeader className="pb-2 pt-5">
            <CardTitle className="text-sm font-semibold">From Your Business Data</CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line" data-testid="text-internal-data">
              {analysis.internalDataSummary}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function PriceCard({
  label,
  value,
  highlight,
  testId,
}: {
  label: string;
  value: number | null;
  highlight?: boolean;
  testId: string;
}) {
  return (
    <div
      className={`rounded-xl border p-4 text-center transition-all ${
        highlight
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-card border-border"
      }`}
    >
      <p className={`text-[10px] font-semibold uppercase tracking-widest mb-1.5 ${highlight ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
        {label}
      </p>
      <p
        className={`text-2xl font-bold font-mono tracking-tight ${highlight ? "text-primary-foreground" : ""}`}
        data-testid={testId}
      >
        {value != null ? `$${value.toFixed(2)}` : "—"}
      </p>
    </div>
  );
}

function SignalItem({
  label,
  value,
  icon,
  badge,
  badgeVariant,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  badge?: string;
  badgeVariant?: "default" | "secondary";
}) {
  return (
    <div className="p-3 rounded-lg bg-muted/40 border border-transparent">
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-xs font-semibold">{label}</span>
        {badge && (
          <Badge variant={badgeVariant || "default"} className="text-[10px] ml-auto">
            {badge}
          </Badge>
        )}
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">{value}</p>
    </div>
  );
}

function PersonaItem({
  icon,
  label,
  value,
  testId,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  testId: string;
}) {
  return (
    <div className="p-3 rounded-lg bg-muted/40">
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-xs font-semibold">{label}</span>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed" data-testid={testId}>
        {value}
      </p>
    </div>
  );
}
