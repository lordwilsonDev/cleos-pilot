import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const stripeMocks = vi.hoisted(() => ({
  createCheckoutSession: vi.fn().mockResolvedValue({
    id: "cs_test_123",
    url: "https://checkout.stripe.com/pay/cs_test_123",
  }),
}));

// Mock the database helpers
vi.mock("./db", () => ({
  createDriver: vi.fn().mockResolvedValue({
    id: 1,
    fullName: "John Smith",
    phone: "2195551234",
    email: "john@test.com",
    licenseNumber: "D123456",
    licenseState: "Indiana",
    licenseExpiry: "2027-01-01",
    vehicleType: "Pickup Truck",
    vehiclePlate: "ABC1234",
    vehicleYear: "2020",
    vehicleMake: "Ford",
    vehicleModel: "F-150",
    insuranceExpiry: "2026-12-01",
    pilotCertified: false,
    bipaConsent: true,
    bipaConsentTimestamp: new Date(),
    paymentStatus: "pending",
    approvalStatus: "pending",
    stripePaymentId: null,
    stripeSessionId: null,
    documentUrls: null,
    qrToken: "test-qr-token-abc123",
    createdAt: new Date(),
    updatedAt: new Date(),
    approvedAt: null,
  }),
  getDriverByStripeSession: vi.fn().mockResolvedValue(null),
  getDriverByQrToken: vi.fn().mockResolvedValue({
    id: 1,
    fullName: "John Smith",
    phone: "2195551234",
    email: "john@test.com",
    licenseNumber: "D123456",
    licenseState: "Indiana",
    licenseExpiry: "2027-01-01",
    vehicleType: "Pickup Truck",
    vehiclePlate: "ABC1234",
    vehicleYear: "2020",
    vehicleMake: "Ford",
    vehicleModel: "F-150",
    insuranceExpiry: "2026-12-01",
    pilotCertified: false,
    bipaConsent: true,
    bipaConsentTimestamp: new Date(),
    paymentStatus: "paid",
    approvalStatus: "approved",
    stripePaymentId: "pi_test_123",
    stripeSessionId: "cs_test_123",
    documentUrls: null,
    qrToken: "test-qr-token-abc123",
    createdAt: new Date(),
    updatedAt: new Date(),
    approvedAt: new Date(),
  }),
  listDrivers: vi.fn().mockResolvedValue([]),
  updateDriverStatus: vi.fn().mockResolvedValue(undefined),
  setDriverStripeSession: vi.fn().mockResolvedValue(undefined),
  updateDriverPayment: vi.fn().mockResolvedValue(undefined),
  getDriverById: vi.fn().mockResolvedValue({
    id: 1,
    fullName: "John Smith",
    phone: "2195551234",
    email: "john@test.com",
    licenseNumber: "D123456",
    licenseState: "Indiana",
    licenseExpiry: "2027-01-01",
    vehicleType: "Pickup Truck",
    vehiclePlate: "ABC1234",
    vehicleYear: "2020",
    vehicleMake: "Ford",
    vehicleModel: "F-150",
    insuranceExpiry: "2026-12-01",
    pilotCertified: false,
    bipaConsent: true,
    bipaConsentTimestamp: new Date(),
    paymentStatus: "pending",
    approvalStatus: "pending",
    stripePaymentId: null,
    stripeSessionId: null,
    documentUrls: null,
    qrToken: "test-qr-token-abc123",
    createdAt: new Date(),
    updatedAt: new Date(),
    approvedAt: null,
  }),
  upsertUser: vi.fn().mockResolvedValue(undefined),
  getUserByOpenId: vi.fn().mockResolvedValue(undefined),
}));

// Mock Stripe
vi.mock("stripe", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      checkout: {
        sessions: {
          create: stripeMocks.createCheckoutSession,
        },
      },
    })),
  };
});

// Mock notification
vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: { host: "localhost:3000" },
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

const validDriverInput = {
  fullName: "John Smith",
  phone: "2195551234",
  email: "john@test.com",
  licenseNumber: "D123456",
  licenseState: "Indiana",
  licenseExpiry: "2027-01-01",
  vehicleType: "Pickup Truck",
  vehiclePlate: "ABC1234",
  vehicleYear: "2020",
  vehicleMake: "Ford",
  vehicleModel: "F-150",
  insuranceExpiry: "2026-12-01",
  pilotCertified: false,
  bipaConsent: true,
};

describe("driver.create", () => {
  it("creates a driver and returns id and qrToken", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.driver.create(validDriverInput);
    expect(result).toHaveProperty("id", 1);
    expect(result).toHaveProperty("qrToken", "test-qr-token-abc123");
  });

  it("rejects invalid email", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.driver.create({ ...validDriverInput, email: "not-an-email" })
    ).rejects.toThrow();
  });

  it("rejects short name", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.driver.create({ ...validDriverInput, fullName: "J" })
    ).rejects.toThrow();
  });
});

describe("driver.getByToken", () => {
  it("returns driver by QR token", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.driver.getByToken({ token: "test-qr-token-abc123" });
    expect(result).not.toBeNull();
    expect(result?.fullName).toBe("John Smith");
    expect(result?.approvalStatus).toBe("approved");
  });
});

describe("driver.list", () => {
  it("returns empty array when no drivers", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.driver.list({});
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("driver.updateStatus", () => {
  it("approves a driver", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.driver.updateStatus({ id: 1, status: "approved" });
    expect(result).toEqual({ success: true });
  });

  it("rejects a driver", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.driver.updateStatus({ id: 1, status: "rejected" });
    expect(result).toEqual({ success: true });
  });
});

describe("driver.createCheckout", () => {
  beforeEach(() => {
    stripeMocks.createCheckoutSession.mockClear();
  });

  it("creates a Stripe checkout session", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.driver.createCheckout({
      driverId: 1,
      email: "john@test.com",
      name: "John Smith",
    });
    expect(result).toHaveProperty("url");
    expect(result.url).toContain("stripe.com");
    expect(stripeMocks.createCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "payment",
        payment_method_types: ["card"],
        customer_email: "john@test.com",
        line_items: [
          expect.objectContaining({
            price_data: expect.objectContaining({
              currency: "usd",
              unit_amount: 15000,
            }),
            quantity: 1,
          }),
        ],
      })
    );
  });
});
