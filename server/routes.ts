import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { openai, replicAI } from "./openai";
import type { CompetitorData, CustomerPersona, DemandSignal, LocalCompetitor, PriceSimulationPoint } from "@shared/schema";
import multer from "multer";
import { testShopifyConnection, listShopifyProducts, updateShopifyVariantPrice, isOAuthConfigured, buildOAuthUrl, generateNonce, exchangeCodeForToken } from "./shopify";
import { z } from "zod";
import { registerRunAnalysis, startScheduler, computeNextRun } from "./scheduler";
import { deepResearch, fetchProductPage, extractPageData } from "./web-research";

const shopifyConnectSchema = z.object({
  storeName: z.string().min(1, "Store name is required"),
  accessToken: z.string().min(1, "Access token is required"),
});

const shopifyUpdatePriceSchema = z.object({
  variantId: z.number({ coerce: true }).positive("Invalid variant ID"),
  price: z.number({ coerce: true }).positive("Price must be positive"),
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.get("/api/analyses", async (_req, res) => {
    try {
      const analyses = await storage.getAllAnalyses();
      res.json(analyses);
    } catch (error) {
      console.error("Error fetching analyses:", error);
      res.status(500).json({ message: "Failed to fetch analyses" });
    }
  });

  app.get("/api/analyses/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const analysis = await storage.getAnalysis(id);
      if (!analysis) return res.status(404).json({ message: "Analysis not found" });
      res.json(analysis);
    } catch (error) {
      console.error("Error fetching analysis:", error);
      res.status(500).json({ message: "Failed to fetch analysis" });
    }
  });

  app.delete("/api/analyses/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteAnalysis(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting analysis:", error);
      res.status(500).json({ message: "Failed to delete analysis" });
    }
  });

  app.post("/api/analyses", upload.array("files", 10), async (req, res) => {
    try {
      const { productInput, businessType, businessLocation } = req.body;
      if (!productInput || !productInput.trim()) {
        return res.status(400).json({ message: "Product URL or name is required" });
      }

      const files = req.files as Express.Multer.File[] | undefined;
      const hasFiles = files && files.length > 0;

      const analysis = await storage.createAnalysis({
        productInput: productInput.trim(),
        businessType: businessType || "online",
        businessLocation: businessLocation?.trim() || null,
        status: "analyzing",
        hasInternalData: hasFiles ? 1 : 0,
      });

      res.json(analysis);

      runAnalysis(analysis.id, productInput.trim(), files || [], {
        businessType: businessType || "online",
        businessLocation: businessLocation?.trim() || null,
      }).catch(err => {
        console.error("Analysis failed:", err);
        storage.updateAnalysis(analysis.id, { status: "failed" });
      });
    } catch (error) {
      console.error("Error creating analysis:", error);
      res.status(500).json({ message: "Failed to create analysis" });
    }
  });

  app.get("/api/analyses/:id/stream", async (req, res) => {
    const id = parseInt(req.params.id);
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const check = async () => {
      const analysis = await storage.getAnalysis(id);
      if (!analysis) {
        res.write(`data: ${JSON.stringify({ type: "error", message: "Not found" })}\n\n`);
        res.end();
        return;
      }

      res.write(`data: ${JSON.stringify({ type: "update", data: analysis })}\n\n`);

      if (analysis.status === "completed" || analysis.status === "failed") {
        res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
        res.end();
        return;
      }

      setTimeout(check, 1500);
    };

    check();

    req.on("close", () => {});
  });

  app.get("/api/shopify/status", async (_req, res) => {
    try {
      const settings = await storage.getShopifySettings();
      if (!settings) return res.json({ connected: false, oauthAvailable: isOAuthConfigured() });
      res.json({ connected: true, storeName: settings.storeName, shopDomain: settings.shopDomain, oauthAvailable: isOAuthConfigured() });
    } catch (error) {
      console.error("Error checking Shopify status:", error);
      res.status(500).json({ message: "Failed to check Shopify status" });
    }
  });

  const oauthNonces = new Map<string, { shop: string; expires: number }>();

  app.get("/api/shopify/auth", (req, res) => {
    if (!isOAuthConfigured()) {
      return res.status(400).json({ message: "Shopify OAuth is not configured. Set SHOPIFY_API_KEY and SHOPIFY_API_SECRET." });
    }

    const shop = (req.query.shop as string || "").trim().replace(/\.myshopify\.com$/, "").replace(/^https?:\/\//, "");
    if (!shop) return res.status(400).json({ message: "Store name is required" });

    const shopDomain = `${shop}.myshopify.com`;
    const nonce = generateNonce();
    oauthNonces.set(nonce, { shop: shopDomain, expires: Date.now() + 10 * 60 * 1000 });

    const protocol = req.headers["x-forwarded-proto"] || "https";
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/shopify/callback`;

    const authUrl = buildOAuthUrl(shopDomain, redirectUri, nonce);
    res.json({ authUrl });
  });

  app.get("/api/shopify/callback", async (req, res) => {
    try {
      const { code, shop, state } = req.query as { code?: string; shop?: string; state?: string };

      if (!code || !shop || !state) {
        return res.redirect("/?shopify_error=missing_params");
      }

      const nonceData = oauthNonces.get(state);
      if (!nonceData || nonceData.expires < Date.now()) {
        oauthNonces.delete(state || "");
        return res.redirect("/?shopify_error=invalid_state");
      }
      oauthNonces.delete(state);

      const shopDomain = typeof shop === "string" ? shop : "";
      const result = await exchangeCodeForToken(shopDomain, code);
      if (!result.success || !result.accessToken) {
        console.error("Shopify token exchange failed:", result.error);
        return res.redirect("/?shopify_error=token_failed");
      }

      const test = await testShopifyConnection(shopDomain, result.accessToken);
      const storeName = test.shopName || shopDomain.replace(".myshopify.com", "");

      await storage.saveShopifySettings({
        storeName,
        accessToken: result.accessToken,
        shopDomain,
      });

      res.send(`<!DOCTYPE html><html><head><title>Connected!</title></head><body style="font-family:system-ui;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f9fafb"><div style="text-align:center"><h2 style="color:#16a34a">Shopify Connected!</h2><p style="color:#6b7280">You can close this tab now.</p><script>setTimeout(()=>window.close(),1500)</script></div></body></html>`);
    } catch (error) {
      console.error("Shopify OAuth callback error:", error);
      res.send(`<!DOCTYPE html><html><head><title>Error</title></head><body style="font-family:system-ui;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f9fafb"><div style="text-align:center"><h2 style="color:#dc2626">Connection Failed</h2><p style="color:#6b7280">Please close this tab and try again.</p></div></body></html>`);
    }
  });

  app.post("/api/shopify/connect", async (req, res) => {
    try {
      const parsed = shopifyConnectSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid input" });
      }
      const { storeName, accessToken } = parsed.data;

      const cleanName = storeName.trim().replace(/\.myshopify\.com$/, "").replace(/^https?:\/\//, "");
      const shopDomain = `${cleanName}.myshopify.com`;

      const test = await testShopifyConnection(shopDomain, accessToken.trim());
      if (!test.success) {
        return res.status(400).json({ message: test.error });
      }

      const settings = await storage.saveShopifySettings({
        storeName: test.shopName || cleanName,
        accessToken: accessToken.trim(),
        shopDomain,
      });

      res.json({ connected: true, storeName: settings.storeName, shopDomain: settings.shopDomain });
    } catch (error) {
      console.error("Error connecting Shopify:", error);
      res.status(500).json({ message: "Failed to connect to Shopify" });
    }
  });

  app.delete("/api/shopify/disconnect", async (_req, res) => {
    try {
      await storage.deleteShopifySettings();
      res.json({ connected: false });
    } catch (error) {
      console.error("Error disconnecting Shopify:", error);
      res.status(500).json({ message: "Failed to disconnect Shopify" });
    }
  });

  app.get("/api/shopify/products", async (req, res) => {
    try {
      const settings = await storage.getShopifySettings();
      if (!settings) return res.status(400).json({ message: "Shopify not connected" });

      const search = req.query.search as string | undefined;
      const products = await listShopifyProducts(settings.shopDomain, settings.accessToken, search);
      res.json(products);
    } catch (error) {
      console.error("Error fetching Shopify products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.post("/api/shopify/update-price", async (req, res) => {
    try {
      const settings = await storage.getShopifySettings();
      if (!settings) return res.status(400).json({ message: "Shopify not connected" });

      const parsed = shopifyUpdatePriceSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid input" });
      }
      const { variantId, price } = parsed.data;

      const result = await updateShopifyVariantPrice(
        settings.shopDomain,
        settings.accessToken,
        variantId,
        price.toFixed(2)
      );

      if (!result.success) {
        return res.status(400).json({ message: result.error });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error updating Shopify price:", error);
      res.status(500).json({ message: "Failed to update price on Shopify" });
    }
  });

  const scheduleSchema = z.object({
    productInput: z.string().min(1),
    frequency: z.enum(["daily", "weekly", "monthly"]),
  });

  app.get("/api/schedules", async (_req, res) => {
    try {
      const schedules = await storage.getAllSchedules();
      res.json(schedules);
    } catch (error) {
      console.error("Error fetching schedules:", error);
      res.status(500).json({ message: "Failed to fetch schedules" });
    }
  });

  app.post("/api/schedules", async (req, res) => {
    try {
      const parsed = scheduleSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid input" });
      }
      const { productInput, frequency } = parsed.data;
      const nextRunAt = computeNextRun(frequency);
      const schedule = await storage.createSchedule({
        productInput,
        frequency,
        enabled: 1,
        nextRunAt,
      });
      res.json(schedule);
    } catch (error) {
      console.error("Error creating schedule:", error);
      res.status(500).json({ message: "Failed to create schedule" });
    }
  });

  const schedulePatchSchema = z.object({
    enabled: z.boolean(),
  });

  app.patch("/api/schedules/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const parsed = schedulePatchSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input: enabled must be a boolean" });
      }
      const schedule = await storage.updateSchedule(id, {
        enabled: parsed.data.enabled ? 1 : 0,
      });
      if (!schedule) return res.status(404).json({ message: "Schedule not found" });
      res.json(schedule);
    } catch (error) {
      console.error("Error updating schedule:", error);
      res.status(500).json({ message: "Failed to update schedule" });
    }
  });

  app.delete("/api/schedules/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteSchedule(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting schedule:", error);
      res.status(500).json({ message: "Failed to delete schedule" });
    }
  });

  registerRunAnalysis(runAnalysis);
  startScheduler();

  return httpServer;
}

interface AnalysisOptions {
  businessType?: "online" | "in_person";
  businessLocation?: string | null;
}

async function runAnalysis(analysisId: number, productInput: string, files: Express.Multer.File[], options: AnalysisOptions = {}) {
  const { businessType = "online", businessLocation = null } = options;
  let internalDataContext = "";
  let webResearchContext = "";
  let localResearchContext = "";
  
  if (files.length > 0) {
    await storage.updateAnalysis(analysisId, { status: "extracting_data" });
    internalDataContext = await extractInternalData(files);
    await storage.updateAnalysis(analysisId, { internalDataSummary: internalDataContext });
  }

  await storage.updateAnalysis(analysisId, { status: "researching_market" });

  try {
    const research = await deepResearch(productInput, businessType as "online" | "in_person", businessLocation);
    webResearchContext = research.webSummary;
    localResearchContext = research.localSummary;
    if (webResearchContext) {
      await storage.updateAnalysis(analysisId, { webResearchSummary: webResearchContext });
    }
    if (localResearchContext) {
      await storage.updateAnalysis(analysisId, { status: "researching_local" });
    }
  } catch (err) {
    console.error("[Analysis] Research failed, continuing with AI knowledge:", err);
  }

  await storage.updateAnalysis(analysisId, { status: "analyzing_market" });

  const isInPerson = businessType === "in_person";
  const locationContext = isInPerson && businessLocation
    ? `\nBusiness Location: ${businessLocation}\nThis is a LOCAL/IN-PERSON business. Focus on local market dynamics, foot traffic, neighborhood demographics, and nearby competitors.`
    : "";

  const localCompetitorInstruction = isInPerson
    ? `
  "localCompetitors": [
    {"name": "Nearby Business Name", "address": "123 Main St, City", "distance": "0.3 miles", "priceRange": "$15-$25", "rating": "4.5/5", "type": "Direct competitor"},
    ... (3-8 nearby competitors with real addresses and distances)
  ],`
    : "";

  const localCompetitorNote = isInPerson
    ? `\nFor the localCompetitors array: find REAL nearby businesses that compete with this product/service in ${businessLocation}. Include their actual addresses, approximate distances, price ranges, and ratings. Think about what a customer walking around that area would see as alternatives.`
    : "";

  const competitorPrompt = `You are an autonomous AI pricing strategist — think of yourself as a tireless research analyst who leaves no stone unturned. Your job is to give small business owners the most accurate, actionable pricing intelligence possible.

Product/Business: ${productInput}
Business Type: ${isInPerson ? "In-Person / Local Business" : "Online / E-commerce"}${locationContext}

${webResearchContext ? `\n=== LIVE WEB RESEARCH DATA ===\nThe following data was gathered from real-time web research. Use this as your PRIMARY source for competitor prices, market data, and trends. Cross-reference and validate:\n\n${webResearchContext}\n=== END WEB RESEARCH ===` : ""}

${localResearchContext ? `\n=== LOCAL COMPETITOR RESEARCH ===\nThe following data was gathered about nearby competitors and local market:\n\n${localResearchContext}\n=== END LOCAL RESEARCH ===` : ""}

${internalDataContext ? `\n=== BUSINESS OWNER'S INTERNAL DATA ===\n${internalDataContext}\n=== END INTERNAL DATA ===` : ""}

IMPORTANT INSTRUCTIONS:
- Use the web research data above as your PRIMARY source. These are REAL prices and REAL competitors found online.
- If web research found specific competitor prices, use those exact numbers — don't make up different ones.
- For in-person businesses, consider local factors: rent costs in the area, foot traffic, local demographics, seasonal tourism, etc.
- Be brutally honest. If the price is too high or too low, say so clearly.
- Think step by step: first understand the product, then the market, then the competition, then calculate optimal pricing.${localCompetitorNote}

Return a JSON object with this exact structure:
{
  "productName": "cleaned product/business name",
  "productCategory": "category",
  "currentPrice": estimated current price as number or null,
  "competitors": [
    {"name": "Real Competitor Name", "price": 23.99, "discount": "10% off if any", "availability": "In Stock"${isInPerson ? ', "address": "Real address if known", "distance": "X miles away"' : ""}},
    ... (3-6 competitors — use REAL ones from research data when available)
  ],${localCompetitorInstruction}
  "customerPersona": {
    "who": "1-2 plain sentences describing the typical buyer${isInPerson ? " — including where they live, how they discover this business" : ""}",
    "ageRange": "e.g. '25–45 years old'",
    "whyTheyBuy": "The main reason they choose this product",
    "whatTheyCareMost": "The one thing that matters most when deciding to buy",
    "typicalBudget": "What they're usually willing to spend",
    "whereTheyShop": "${isInPerson ? "Where else they shop locally — mention specific nearby stores or areas" : "Where they typically find and buy products like this online"}",
    "priceSensitivity": "low" or "medium" or "high"
  },
  "demandSignals": {
    "trend": "Is demand going up, down, or staying flat? Plain explanation with real data points from the research.",
    "trendDirection": "up" or "down" or "stable",
    "trendPercentage": number (e.g. 18 for 18%),
    "seasonality": "When does this sell best and worst?${isInPerson ? " Include local events, tourist seasons, weather impacts." : ""}",
    "searchVolume": "How much interest exists — reference actual search data or review counts if available from research.",
    "priceVolatility": "Do prices change often in this market? Reference actual price changes seen in research."
  },
  "marketAverage": average market price as number (calculated from REAL competitor prices found in research),
  "priceSimulation": [
    {"price": X, "expectedDemand": Y, "expectedRevenue": Z, "expectedProfit": W},
    ... (8-10 price points from low to high, with realistic demand curves)
  ],
  "optimalPrice": recommended optimal price as number,
  "marketPosition": "Premium" or "Mid-range" or "Budget" or "Slightly Premium" etc.,
  "revenueImpact": "+X%" or "-X%" revenue change from moving to optimal price,
  "profitImpact": "+X%" or "-X%" profit change from moving to optimal price,
  "summary": "2-3 sentences. Be specific — reference actual competitors and prices from the research. ${isInPerson ? "Include relevant local context." : ""}",
  "keyInsight": "The single most important thing the owner should understand — backed by data.",
  "recommendedAction": "Step-by-step actions. Be specific and practical.${isInPerson ? " Include local-specific advice like signage, local marketing, or neighborhood partnerships." : ""}"
}

Use the real data from web research whenever available. Make the price simulation realistic with clear profit peaks. Keep language simple and direct.`;

  try {
    const response = await replicAI.chat.completions.create({
      model: "gpt-5.2",
      messages: [{ role: "user", content: competitorPrompt }],
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error("No response from AI");

    const cleaned = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
    const result = JSON.parse(cleaned);

    await storage.updateAnalysis(analysisId, {
      status: "completed",
      productName: result.productName,
      productCategory: result.productCategory,
      currentPrice: result.currentPrice,
      optimalPrice: result.optimalPrice,
      marketAverage: result.marketAverage,
      revenueImpact: result.revenueImpact,
      profitImpact: result.profitImpact,
      marketPosition: result.marketPosition,
      summary: result.summary,
      keyInsight: result.keyInsight,
      recommendedAction: result.recommendedAction,
      competitors: result.competitors as CompetitorData[],
      localCompetitors: result.localCompetitors as LocalCompetitor[] || null,
      demandSignals: result.demandSignals as DemandSignal,
      priceSimulation: result.priceSimulation as PriceSimulationPoint[],
      customerPersona: result.customerPersona as CustomerPersona,
    });
  } catch (error) {
    console.error("AI analysis failed:", error);
    await storage.updateAnalysis(analysisId, { status: "failed" });
  }
}

async function extractInternalData(files: Express.Multer.File[]): Promise<string> {
  const summaries: string[] = [];
  
  for (const file of files) {
    const ext = file.originalname.split(".").pop()?.toLowerCase() || "";
    let fileContent = "";

    if (["csv", "txt"].includes(ext)) {
      fileContent = file.buffer.toString("utf-8").slice(0, 10000);
    } else if (["xlsx", "xls"].includes(ext)) {
      fileContent = `[Excel file: ${file.originalname}, ${(file.size / 1024).toFixed(1)}KB]`;
    } else if (["pdf", "doc", "docx"].includes(ext)) {
      fileContent = `[Document file: ${file.originalname}, ${(file.size / 1024).toFixed(1)}KB]`;
    } else if (["pptx", "ppt"].includes(ext)) {
      fileContent = `[Presentation file: ${file.originalname}, ${(file.size / 1024).toFixed(1)}KB]`;
    } else if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) {
      try {
        const base64 = file.buffer.toString("base64");
        const visionResponse = await replicAI.chat.completions.create({
          model: "gpt-5.2",
          messages: [{
            role: "user",
            content: [
              { type: "text", text: "Extract any pricing, sales, cost, or business data from this image. Look for price tags, charts, tables, or any numerical business information. Provide a structured summary." },
              { type: "image_url", image_url: { url: `data:image/${ext === "jpg" ? "jpeg" : ext};base64,${base64}` } },
            ],
          }],
          max_completion_tokens: 2048,
        });
        fileContent = visionResponse.choices[0]?.message?.content || "Could not extract data from image";
      } catch {
        fileContent = `[Image file: ${file.originalname}]`;
      }
    } else {
      fileContent = file.buffer.toString("utf-8").slice(0, 5000);
    }

    if (fileContent) {
      summaries.push(`File: ${file.originalname}\n${fileContent}`);
    }
  }

  if (summaries.length === 0) return "";

  try {
    const extractResponse = await replicAI.chat.completions.create({
      model: "gpt-5.2",
      messages: [{
        role: "user",
        content: `Extract and summarize all business-relevant data from these files. Focus on: pricing data, sales volumes, revenue, costs, margins, marketing positioning, target demographics, and any other business intelligence.\n\n${summaries.join("\n\n---\n\n")}`,
      }],
    });
    return extractResponse.choices[0]?.message?.content || summaries.join("\n");
  } catch {
    return summaries.join("\n");
  }
}
