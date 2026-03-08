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

  const trendIcon = analysis.demandSignals?.trendDirection === "up"
    ? <TrendingUp className="w-4 h-4 text-chart-2" />
    : analysis.demandSignals?.trendDirection === "down"
    ? <TrendingDown className="w-4 h-4 text-destructive" />
    : <Minus className="w-4 h-4 text-muted-foreground" />;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold tracking-tight" data-testid="text-report-title">
            {analysis.productName || analysis.productInput}
          </h2>
          {analysis.productCategory && (
            <p className="text-sm text-muted-foreground mt-1" data-testid="text-product-category">
              {analysis.productCategory}
            </p>
          )}
        </div>
        {analysis.marketPosition && (
          <Badge variant="secondary" data-testid="badge-market-position">
            {analysis.marketPosition}
          </Badge>
        )}
      </div>

      {analysis.summary && (
        <Card className="bg-primary/5 border-none">
          <CardContent className="py-4 px-5">
            <div className="flex gap-3">
              <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <p className="text-sm leading-relaxed" data-testid="text-summary">
                {analysis.summary}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <PriceCard
          label="Your Price"
          value={analysis.currentPrice}
          testId="card-your-price"
        />
        <PriceCard
          label="Optimal Price"
          value={analysis.optimalPrice}
          highlight
          testId="card-optimal-price"
        />
        <PriceCard
          label="Market Average"
          value={analysis.marketAverage}
          testId="card-market-average"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {analysis.revenueImpact && (
          <Card>
            <CardContent className="py-4 px-5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-chart-2/10 flex items-center justify-center shrink-0">
                <BarChart3 className="w-5 h-5 text-chart-2" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">More Sales You Could Make</p>
                <p className="text-lg font-bold text-chart-2" data-testid="text-revenue-impact">
                  {analysis.revenueImpact}
                </p>
              </div>
            </CardContent>
          </Card>
        )}
        {analysis.profitImpact && (
          <Card>
            <CardContent className="py-4 px-5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-chart-1/10 flex items-center justify-center shrink-0">
                <DollarSign className="w-5 h-5 text-chart-1" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">More Profit You'd Keep</p>
                <p className="text-lg font-bold text-chart-1" data-testid="text-profit-impact">
                  {analysis.profitImpact}
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {analysis.priceSimulation && analysis.priceSimulation.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="w-4 h-4" />
              What Happens If You Change Your Price?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64" data-testid="chart-profit-simulation">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analysis.priceSimulation} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <defs>
                    <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="price"
                    tickFormatter={(v) => `$${v}`}
                    fontSize={12}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <YAxis
                    tickFormatter={(v) => `$${v}`}
                    fontSize={12}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                    formatter={(value: number) => [`$${value.toFixed(2)}`, ""]}
                    labelFormatter={(label) => `Price: $${label}`}
                  />
                  {analysis.optimalPrice && (
                    <ReferenceLine
                      x={analysis.optimalPrice}
                      stroke="hsl(var(--chart-2))"
                      strokeDasharray="5 5"
                      label={{ value: "Optimal", position: "top", fontSize: 11, fill: "hsl(var(--chart-2))" }}
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="expectedProfit"
                    stroke="hsl(var(--chart-1))"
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

      {analysis.competitors && analysis.competitors.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4" />
              What Others Are Charging
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div style={{ height: Math.max(220, (analysis.competitors?.length || 0) * 56) }} data-testid="chart-competitors">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analysis.competitors}
                  margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                  layout="vertical"
                  barSize={18}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" tickFormatter={(v) => `$${v}`} fontSize={12} stroke="hsl(var(--muted-foreground))" />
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
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                    formatter={(value: number) => [`$${value.toFixed(2)}`, "Price"]}
                  />
                  <Bar dataKey="price" radius={[0, 4, 4, 0]}>
                    {analysis.competitors.map((_, index) => (
                      <Cell
                        key={index}
                        fill={`hsl(var(--chart-${(index % 5) + 1}))`}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 space-y-2">
              {analysis.competitors.map((comp, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-2 text-sm py-1.5 px-3 rounded-md bg-muted/30"
                  data-testid={`competitor-row-${i}`}
                >
                  <span className="font-medium truncate">{comp.name}</span>
                  <div className="flex items-center gap-3 shrink-0">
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

      {analysis.customerPersona && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4" />
              Who's Buying This?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4" data-testid="text-customer-who">
              {analysis.customerPersona.who}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <PersonaItem
                icon={<Heart className="w-3.5 h-3.5 text-chart-4" />}
                label="Why they buy"
                value={analysis.customerPersona.whyTheyBuy}
                testId="text-persona-why"
              />
              <PersonaItem
                icon={<Zap className="w-3.5 h-3.5 text-chart-1" />}
                label="What matters most"
                value={analysis.customerPersona.whatTheyCareMost}
                testId="text-persona-cares"
              />
              <PersonaItem
                icon={<Wallet className="w-3.5 h-3.5 text-chart-2" />}
                label="Their usual budget"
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
            <div className="mt-3 flex items-center gap-2">
              <ShoppingBag className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                Age range: <span className="font-medium text-foreground">{analysis.customerPersona.ageRange}</span>
              </span>
              <span className="text-muted-foreground mx-1">·</span>
              <span className="text-xs text-muted-foreground">
                Price sensitivity:{" "}
                <span className={`font-medium ${
                  analysis.customerPersona.priceSensitivity === "low"
                    ? "text-chart-2"
                    : analysis.customerPersona.priceSensitivity === "high"
                    ? "text-destructive"
                    : "text-chart-4"
                }`} data-testid="text-persona-sensitivity">
                  {analysis.customerPersona.priceSensitivity === "low"
                    ? "Low — price doesn't stop them"
                    : analysis.customerPersona.priceSensitivity === "high"
                    ? "High — price is a big factor"
                    : "Medium — price matters but isn't everything"}
                </span>
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {analysis.demandSignals && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="w-4 h-4" />
              Is Demand Growing?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SignalItem
                label="Demand Trend"
                value={analysis.demandSignals.trend}
                icon={trendIcon}
                badge={`${analysis.demandSignals.trendDirection === "up" ? "+" : ""}${analysis.demandSignals.trendPercentage}%`}
                badgeVariant={analysis.demandSignals.trendDirection === "up" ? "default" : "secondary"}
              />
              <SignalItem
                label="Best & Worst Times to Sell"
                value={analysis.demandSignals.seasonality}
              />
              <SignalItem
                label="How Many People Search for This"
                value={analysis.demandSignals.searchVolume}
              />
              <SignalItem
                label="How Often Prices Change"
                value={analysis.demandSignals.priceVolatility}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {analysis.keyInsight && (
        <Card>
          <CardContent className="py-4 px-5">
            <div className="flex gap-3">
              <Lightbulb className="w-5 h-5 text-chart-4 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold mb-1">The Most Important Thing to Know</p>
                <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-key-insight">
                  {analysis.keyInsight}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {analysis.recommendedAction && (
        <Card className="bg-chart-2/5 border-none">
          <CardContent className="py-4 px-5">
            <div className="flex gap-3">
              <ArrowRight className="w-5 h-5 text-chart-2 shrink-0 mt-0.5" />
              <div className="w-full">
                <p className="text-sm font-semibold mb-1">What You Should Do Next</p>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line" data-testid="text-recommended-action">
                  {analysis.recommendedAction}
                </p>
                <div className="mt-4 pt-3 border-t border-chart-2/20">
                  {isConfirmed ? (
                    <div className="flex items-center gap-2 text-sm text-chart-2 font-medium" data-testid="text-confirmed-status">
                      <CheckCircle2 className="w-4 h-4" />
                      Decision confirmed — your Amazon store update is on its way.
                    </div>
                  ) : (
                    <button
                      className="flex items-center gap-1.5 text-sm text-chart-2 font-medium hover:underline"
                      onClick={() => setShowConfirmDialog(true)}
                      data-testid="button-confirm-decision"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Confirm this decision and apply it automatically
                    </button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="max-w-md" data-testid="dialog-confirm">
          <DialogHeader>
            <DialogTitle>Apply This Recommendation</DialogTitle>
            <DialogDescription>
              If you confirm, here's exactly what will happen automatically:
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="flex items-start gap-3 p-3 rounded-md bg-muted/40">
              <div className="w-7 h-7 rounded-full bg-chart-2/15 flex items-center justify-center shrink-0 mt-0.5">
                <Store className="w-3.5 h-3.5 text-chart-2" />
              </div>
              <div>
                <p className="text-sm font-semibold">Step 1 — Connect to your Amazon store</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  We'll link directly to your Amazon Seller account so we can make the price change on your behalf.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-md bg-muted/40">
              <div className="w-7 h-7 rounded-full bg-chart-1/15 flex items-center justify-center shrink-0 mt-0.5">
                <Tag className="w-3.5 h-3.5 text-chart-1" />
              </div>
              <div>
                <p className="text-sm font-semibold">
                  Step 2 — Update your price to{" "}
                  {analysis.optimalPrice != null ? `$${analysis.optimalPrice.toFixed(2)}` : "the recommended price"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Your product listing will be updated automatically. You can undo this at any time.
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

      {analysis.internalDataSummary && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">From Your Business Data</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line" data-testid="text-internal-data">
              {analysis.internalDataSummary}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function PriceCard({ label, value, highlight, testId }: { label: string; value: number | null; highlight?: boolean; testId: string }) {
  return (
    <Card className={highlight ? "ring-2 ring-primary/20" : ""}>
      <CardContent className="py-4 px-5 text-center">
        <p className="text-xs text-muted-foreground mb-1">{label}</p>
        <p
          className={`text-2xl font-bold font-mono ${highlight ? "text-primary" : ""}`}
          data-testid={testId}
        >
          {value != null ? `$${value.toFixed(2)}` : "N/A"}
        </p>
      </CardContent>
    </Card>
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
    <div className="p-3 rounded-md bg-muted/30">
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <span className="text-xs font-semibold">{label}</span>
        {badge && <Badge variant={badgeVariant || "default"} className="text-[10px] ml-auto">{badge}</Badge>}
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
    <div className="p-3 rounded-md bg-muted/30">
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-xs font-semibold">{label}</span>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed" data-testid={testId}>{value}</p>
    </div>
  );
}
