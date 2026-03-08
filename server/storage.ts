import { type Analysis, type InsertAnalysis, analyses, type ShopifySettings, type InsertShopifySettings, shopifySettings, type ScheduledAnalysis, type InsertScheduledAnalysis, scheduledAnalyses } from "@shared/schema";
import { db } from "./db";
import { eq, desc, lte, and } from "drizzle-orm";

export interface IStorage {
  createAnalysis(data: InsertAnalysis): Promise<Analysis>;
  getAnalysis(id: number): Promise<Analysis | undefined>;
  getAllAnalyses(): Promise<Analysis[]>;
  updateAnalysis(id: number, data: Partial<InsertAnalysis>): Promise<Analysis | undefined>;
  deleteAnalysis(id: number): Promise<void>;
  getShopifySettings(): Promise<ShopifySettings | undefined>;
  saveShopifySettings(data: InsertShopifySettings): Promise<ShopifySettings>;
  deleteShopifySettings(): Promise<void>;
  createSchedule(data: InsertScheduledAnalysis): Promise<ScheduledAnalysis>;
  getSchedule(id: number): Promise<ScheduledAnalysis | undefined>;
  getAllSchedules(): Promise<ScheduledAnalysis[]>;
  updateSchedule(id: number, data: Partial<InsertScheduledAnalysis>): Promise<ScheduledAnalysis | undefined>;
  deleteSchedule(id: number): Promise<void>;
  getDueSchedules(): Promise<ScheduledAnalysis[]>;
}

export class DatabaseStorage implements IStorage {
  async createAnalysis(data: InsertAnalysis): Promise<Analysis> {
    const [analysis] = await db.insert(analyses).values(data).returning();
    return analysis;
  }

  async getAnalysis(id: number): Promise<Analysis | undefined> {
    const [analysis] = await db.select().from(analyses).where(eq(analyses.id, id));
    return analysis;
  }

  async getAllAnalyses(): Promise<Analysis[]> {
    return db.select().from(analyses).orderBy(desc(analyses.createdAt));
  }

  async updateAnalysis(id: number, data: Partial<InsertAnalysis>): Promise<Analysis | undefined> {
    const [analysis] = await db.update(analyses).set(data).where(eq(analyses.id, id)).returning();
    return analysis;
  }

  async deleteAnalysis(id: number): Promise<void> {
    await db.delete(analyses).where(eq(analyses.id, id));
  }

  async getShopifySettings(): Promise<ShopifySettings | undefined> {
    const [settings] = await db.select().from(shopifySettings).orderBy(desc(shopifySettings.createdAt)).limit(1);
    return settings;
  }

  async saveShopifySettings(data: InsertShopifySettings): Promise<ShopifySettings> {
    await db.delete(shopifySettings);
    const [settings] = await db.insert(shopifySettings).values(data).returning();
    return settings;
  }

  async deleteShopifySettings(): Promise<void> {
    await db.delete(shopifySettings);
  }

  async createSchedule(data: InsertScheduledAnalysis): Promise<ScheduledAnalysis> {
    const [schedule] = await db.insert(scheduledAnalyses).values(data).returning();
    return schedule;
  }

  async getSchedule(id: number): Promise<ScheduledAnalysis | undefined> {
    const [schedule] = await db.select().from(scheduledAnalyses).where(eq(scheduledAnalyses.id, id));
    return schedule;
  }

  async getAllSchedules(): Promise<ScheduledAnalysis[]> {
    return db.select().from(scheduledAnalyses).orderBy(desc(scheduledAnalyses.createdAt));
  }

  async updateSchedule(id: number, data: Partial<InsertScheduledAnalysis>): Promise<ScheduledAnalysis | undefined> {
    const [schedule] = await db.update(scheduledAnalyses).set(data).where(eq(scheduledAnalyses.id, id)).returning();
    return schedule;
  }

  async deleteSchedule(id: number): Promise<void> {
    await db.delete(scheduledAnalyses).where(eq(scheduledAnalyses.id, id));
  }

  async getDueSchedules(): Promise<ScheduledAnalysis[]> {
    return db.select().from(scheduledAnalyses).where(
      and(
        eq(scheduledAnalyses.enabled, 1),
        lte(scheduledAnalyses.nextRunAt, new Date())
      )
    );
  }
}

export const storage = new DatabaseStorage();
