import {
  boolean,
  date,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Drivers ───────────────────────────────────────────────────────────────

export const drivers = mysqlTable("drivers", {
  id: int("id").autoincrement().primaryKey(),
  // Personal info
  fullName: varchar("full_name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 30 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  // License
  licenseNumber: varchar("license_number", { length: 64 }).notNull(),
  licenseState: varchar("license_state", { length: 64 }).notNull(),
  licenseExpiry: date("license_expiry").notNull(),
  // Vehicle
  vehicleType: varchar("vehicle_type", { length: 128 }).notNull(),
  vehiclePlate: varchar("vehicle_plate", { length: 32 }).notNull(),
  vehicleYear: varchar("vehicle_year", { length: 8 }).notNull(),
  vehicleMake: varchar("vehicle_make", { length: 64 }).notNull(),
  vehicleModel: varchar("vehicle_model", { length: 64 }).notNull(),
  // Insurance
  insuranceExpiry: date("insurance_expiry").notNull(),
  // Certification
  pilotCertified: boolean("pilot_certified").default(false).notNull(),
  // BIPA consent
  bipaConsent: boolean("bipa_consent").default(false).notNull(),
  bipaConsentTimestamp: timestamp("bipa_consent_timestamp"),
  // Payment
  paymentStatus: mysqlEnum("payment_status", ["pending", "paid", "failed"]).default("pending").notNull(),
  stripePaymentId: varchar("stripe_payment_id", { length: 255 }),
  stripeSessionId: varchar("stripe_session_id", { length: 255 }),
  // Approval
  approvalStatus: mysqlEnum("approval_status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  approvedAt: timestamp("approved_at"),
  // Documents (S3 URLs stored as JSON)
  documentUrls: json("document_urls").$type<{
    licensePhoto?: string;
    insuranceCard?: string;
    vehiclePhoto?: string;
  }>(),
  // QR verification token
  qrToken: varchar("qr_token", { length: 64 }).notNull().unique(),
  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type Driver = typeof drivers.$inferSelect;
export type InsertDriver = typeof drivers.$inferInsert;
