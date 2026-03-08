import { type Analysis, type InsertAnalysis, analyses, type ShopifySettings, type InsertShopifySettings, shopifySettings, type ScheduledAnalysis, type InsertScheduledAnalysis, scheduledAnalyses, type User, users } from "@shared/schema";
import { db } from "./db";
import { eq, desc, lte, and } from "drizzle-orm";

export interface IStorage {
  findOrCreateUser(googleId: string, email: string, name: string | null, picture: string | null): Promise<User>;
  getUser(id: number): Promise<User | undefined>;
  createAnalysis(data: InsertAnalysis): Promise<Analysis>;
  getAnalysis(id: number): Promise<Analysis | undefined>;
  getAllAnalyses(userId?: number): Promise<Analysis[]>;
  updateAnalysis(id: number, data: Partial<InsertAnalysis>): Promise<Analysis | undefined>;
  deleteAnalysis(id: number): Promise<void>;
  getShopifySettings(): Promise<ShopifySettings | undefined>;
  saveShopifySettings(data: InsertShopifySettings): Promise<ShopifySettings>;
  deleteShopifySettings(): Promise<void>;
  createSchedule(data: InsertScheduledAnalysis): Promise<ScheduledAnalysis>;
  getSchedule(id: number): Promise<ScheduledAnalysis | undefined>;
  getAllSchedules(userId?: number): Promise<ScheduledAnalysis[]>;
  updateSchedule(id: number, data: Partial<InsertScheduledAnalysis>): Promise<ScheduledAnalysis | undefined>;
  deleteSchedule(id: number): Promise<void>;
  getDueSchedules(): Promise<ScheduledAnalysis[]>;
}

export class DatabaseStorage implements IStorage {
  async findOrCreateUser(googleId: string, email: string, name: string | null, picture: string | null): Promise<User> {
    const [existing] = await db.select().from(users).where(eq(users.googleId, googleId));
    if (existing) {
      const [updated] = await db.update(users).set({ email, name, picture }).where(eq(users.id, existing.id)).returning();
      return updated;
    }
    const [user] = await db.insert(users).values({ googleId, email, name, picture }).returning();
    return user;
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async createAnalysis(data: InsertAnalysis): Promise<Analysis> {
    const [analysis] = await db.insert(analyses).values(data).returning();
    return analysis;
  }

  async getAnalysis(id: number): Promise<Analysis | undefined> {
    const [analysis] = await db.select().from(analyses).where(eq(analyses.id, id));
    return analysis;
  }

  async getAllAnalyses(userId?: number): Promise<Analysis[]> {
    if (userId) {
      return db.select().from(analyses).where(eq(analyses.userId, userId)).orderBy(desc(analyses.createdAt));
    }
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

  async getAllSchedules(userId?: number): Promise<ScheduledAnalysis[]> {
    if (userId) {
      return db.select().from(scheduledAnalyses).where(eq(scheduledAnalyses.userId, userId)).orderBy(desc(scheduledAnalyses.createdAt));
    }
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
