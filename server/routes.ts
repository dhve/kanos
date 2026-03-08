import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { openai, replicAI } from "./openai";
import type { CompetitorData, CustomerPersona, DemandSignal, PriceSimulationPoint } from "@shared/schema";
import multer from "multer";
import { testShopifyConnection, listShopifyProducts, updateShopifyVariantPrice, isOAuthConfigured, buildOAuthUrl, generateNonce, exchangeCodeForToken } from "./shopify";
import { z } from "zod";
import { registerRunAnalysis, startScheduler, computeNextRun } from "./scheduler";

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
      const { productInput } = req.body;
      if (!productInput || !productInput.trim()) {
        return res.status(400).json({ message: "Product URL or name is required" });
      }

      const files = req.files as Express.Multer.File[] | undefined;
      const hasFiles = files && files.length > 0;

      const analysis = await storage.createAnalysis({
        productInput: productInput.trim(),
        status: "analyzing",
        hasInternalData: hasFiles ? 1 : 0,
      });

      res.json(analysis);

      runAnalysis(analysis.id, productInput.trim(), files || []).catch(err => {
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

async function runAnalysis(analysisId: number, productInput: string, files: Express.Multer.File[]) {
  let internalDataContext = "";
  
  if (files.length > 0) {
    await storage.updateAnalysis(analysisId, { status: "extracting_data" });
    internalDataContext = await extractInternalData(files);
    await storage.updateAnalysis(analysisId, { internalDataSummary: internalDataContext });
  }

  await storage.updateAnalysis(analysisId, { status: "discovering_competitors" });

  const competitorPrompt = `You are a pricing advisor helping small business owners understand their product's market position. Use plain, everyday language — avoid jargon. Write as if explaining to a friend who runs a small shop, not to a finance professional.

Product: ${productInput}
${internalDataContext ? `\nBusiness data provided by the owner:\n${internalDataContext}` : ""}

Return a JSON object with this exact structure:
{
  "productName": "cleaned product name",
  "productCategory": "product category",
  "currentPrice": estimated current price as number or null,
  "competitors": [
    {"name": "Competitor Name", "price": 23.99, "discount": "10% off", "availability": "In Stock"},
    ... (3-5 competitors)
  ],
  "customerPersona": {
    "who": "1-2 plain sentences describing the typical buyer — e.g. 'Most buyers are working parents who want a fast, healthy breakfast option for their kids.'",
    "ageRange": "e.g. '25–45 years old'",
    "whyTheyBuy": "The main reason they choose this product — in simple terms, e.g. 'They want to save time without sacrificing quality.'",
    "whatTheyCareMost": "The one thing that matters most to them when deciding to buy — e.g. 'Value for money and reliability.'",
    "typicalBudget": "What they're usually willing to spend — e.g. 'Around $20–$35 per purchase.'",
    "whereTheyShop": "Where they typically find and buy products like this — e.g. 'Amazon, local stores, or Instagram shops.'",
    "priceSensitivity": "low" or "medium" or "high" (how much the price affects their decision)
  },
  "demandSignals": {
    "trend": "Is demand going up, down, or staying flat? Plain explanation of why — e.g. 'More people are searching for this lately, driven by a rise in home cooking.'",
    "trendDirection": "up" or "down" or "stable",
    "trendPercentage": number (e.g. 18 for 18%),
    "seasonality": "When does this sell best and worst during the year? e.g. 'Sales peak in November and December. Summer months tend to be slower.'",
    "searchVolume": "How often are people searching for this online? e.g. 'A lot — about 50,000 searches per month and growing.'",
    "priceVolatility": "Do prices change often in this market? e.g. 'Prices are fairly stable. Competitors rarely change their pricing more than once a quarter.'"
  },
  "marketAverage": average market price as number,
  "priceSimulation": [
    {"price": 15, "expectedDemand": 100, "expectedRevenue": 1500, "expectedProfit": 450},
    ... (8-10 price points from low to high)
  ],
  "optimalPrice": recommended optimal price as number,
  "marketPosition": "Premium" or "Mid-range" or "Budget" or "Slightly Premium" etc.,
  "revenueImpact": "+X%" revenue change from moving to the optimal price,
  "profitImpact": "+X%" profit change from moving to the optimal price,
  "summary": "2-3 plain sentences summing up where this product sits in the market and what the owner should know. No jargon. Write like a knowledgeable friend giving advice.",
  "keyInsight": "The single most important thing the owner should understand about their pricing — in one or two simple sentences.",
  "recommendedAction": "Step-by-step actions the owner should take. Be specific and practical. Use simple language."
}

Use realistic, data-driven numbers. If the input is a URL, figure out what the product is. Make sure the price simulation clearly shows where profit is highest. Keep all text fields simple and easy to read.`;

  try {
    await storage.updateAnalysis(analysisId, { status: "analyzing_market" });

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
