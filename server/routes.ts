import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { openai, replicAI } from "./openai";
import type { CompetitorData, DemandSignal, PriceSimulationPoint } from "@shared/schema";
import multer from "multer";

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

  const competitorPrompt = `You are a market research AI. Analyze this product and provide competitor intelligence.

Product: ${productInput}
${internalDataContext ? `\nInternal business data:\n${internalDataContext}` : ""}

Return a JSON object with this exact structure:
{
  "productName": "cleaned product name",
  "productCategory": "product category",
  "currentPrice": estimated current price as number or null,
  "competitors": [
    {"name": "Competitor Name", "price": 23.99, "discount": "10% off", "availability": "In Stock"},
    ... (3-5 competitors)
  ],
  "demandSignals": {
    "trend": "description of demand trend",
    "trendDirection": "up" or "down" or "stable",
    "trendPercentage": number (e.g. 18 for 18%),
    "seasonality": "description of seasonal patterns",
    "searchVolume": "high/medium/low with context",
    "priceVolatility": "description of price stability"
  },
  "marketAverage": average market price as number,
  "priceSimulation": [
    {"price": 15, "expectedDemand": 100, "expectedRevenue": 1500, "expectedProfit": 450},
    ... (8-10 price points from low to high)
  ],
  "optimalPrice": recommended optimal price as number,
  "marketPosition": "Premium" or "Mid-range" or "Budget" or "Slightly Premium" etc.,
  "revenueImpact": "+X%" revenue change,
  "profitImpact": "+X%" profit change,
  "summary": "2-3 sentence executive summary of the pricing situation",
  "keyInsight": "1-2 sentence key strategic insight",
  "recommendedAction": "Clear action steps for the business owner"
}

Be realistic and data-driven. If the input is a URL, analyze what the product likely is. Generate plausible competitor data based on market knowledge. Make the price simulation show a clear profit-maximizing sweet spot.`;

  try {
    await storage.updateAnalysis(analysisId, { status: "analyzing_market" });

    const response = await openai.chat.completions.create({
      model: "MiniMaxAI/MiniMax-M2.5",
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
    const extractResponse = await openai.chat.completions.create({
      model: "MiniMaxAI/MiniMax-M2.5",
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
