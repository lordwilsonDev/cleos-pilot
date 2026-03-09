import { eq, desc, like, or, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, drivers, InsertDriver, Driver } from "../drizzle/schema";
import { ENV } from "./_core/env";
import { nanoid } from "nanoid";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── User helpers ─────────────────────────────────────────────────────────────

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  type TextField = (typeof textFields)[number];
  const assignNullable = (field: TextField) => {
    const value = user[field];
    if (value === undefined) return;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  };
  textFields.forEach(assignNullable);
  if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Driver helpers ───────────────────────────────────────────────────────────

export async function createDriver(data: Omit<InsertDriver, "qrToken">): Promise<Driver> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const qrToken = nanoid(32);
  await db.insert(drivers).values({ ...data, qrToken });
  const result = await db.select().from(drivers).where(eq(drivers.qrToken, qrToken)).limit(1);
  if (!result[0]) throw new Error("Failed to retrieve created driver");
  return result[0];
}

export async function getDriverById(id: number): Promise<Driver | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(drivers).where(eq(drivers.id, id)).limit(1);
  return result[0];
}

export async function getDriverByQrToken(token: string): Promise<Driver | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(drivers).where(eq(drivers.qrToken, token)).limit(1);
  return result[0];
}

export async function getDriverByEmail(email: string): Promise<Driver | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(drivers).where(eq(drivers.email, email)).limit(1);
  return result[0];
}

export async function getDriverByStripeSession(sessionId: string): Promise<Driver | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(drivers).where(eq(drivers.stripeSessionId, sessionId)).limit(1);
  return result[0];
}

export async function listDrivers(filters?: {
  search?: string;
  approvalStatus?: "pending" | "approved" | "rejected";
  paymentStatus?: "pending" | "paid" | "failed";
}): Promise<Driver[]> {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.search) {
    const s = `%${filters.search}%`;
    conditions.push(or(like(drivers.fullName, s), like(drivers.email, s), like(drivers.phone, s)));
  }
  if (filters?.approvalStatus) conditions.push(eq(drivers.approvalStatus, filters.approvalStatus));
  if (filters?.paymentStatus) conditions.push(eq(drivers.paymentStatus, filters.paymentStatus));

  const query = db.select().from(drivers).orderBy(desc(drivers.createdAt));
  if (conditions.length > 0) {
    return query.where(and(...conditions));
  }
  return query;
}

export async function updateDriverPayment(
  sessionId: string,
  stripePaymentId: string
): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db
    .update(drivers)
    .set({
      paymentStatus: "paid",
      approvalStatus: "approved",
      stripePaymentId,
      approvedAt: new Date(),
    })
    .where(eq(drivers.stripeSessionId, sessionId));
}

export async function updateDriverStatus(
  id: number,
  status: "approved" | "rejected"
): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db
    .update(drivers)
    .set({
      approvalStatus: status,
      approvedAt: status === "approved" ? new Date() : null,
    })
    .where(eq(drivers.id, id));
}

export async function setDriverStripeSession(id: number, sessionId: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(drivers).set({ stripeSessionId: sessionId }).where(eq(drivers.id, id));
}
