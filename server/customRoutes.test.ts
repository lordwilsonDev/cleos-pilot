import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const stripeMocks = vi.hoisted(() => ({
  constructEvent: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  updateDriverPayment: vi.fn(),
  getDriverByStripeSession: vi.fn(),
}));

const emailMocks = vi.hoisted(() => ({
  sendDriverConfirmationEmail: vi.fn(),
}));

vi.mock("stripe", () => ({
  default: vi.fn().mockImplementation(() => ({
    webhooks: { constructEvent: stripeMocks.constructEvent },
  })),
}));

vi.mock("./db", () => ({
  updateDriverPayment: dbMocks.updateDriverPayment,
  getDriverByStripeSession: dbMocks.getDriverByStripeSession,
}));

vi.mock("./storage", () => ({ storagePut: vi.fn() }));
vi.mock("./email", () => ({ sendDriverConfirmationEmail: emailMocks.sendDriverConfirmationEmail }));
vi.mock("./_core/notification", () => ({ notifyOwner: vi.fn() }));

import { registerCustomRoutes } from "./customRoutes";

type RouteHandler = (req: any, res: any) => Promise<void>;

function makeApp() {
  const handlers = new Map<string, RouteHandler>();
  return {
    post: vi.fn((path: string, ...middleware: RouteHandler[]) => {
      handlers.set(path, middleware[middleware.length - 1]);
    }),
    handler: (path: string) => handlers.get(path),
  };
}

function makeResponse() {
  return {
    json: vi.fn(),
    status: vi.fn().mockReturnThis(),
    send: vi.fn(),
  };
}

describe("Stripe payment webhook", () => {
  const originalWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
    dbMocks.getDriverByStripeSession.mockResolvedValue({
      fullName: "John Smith",
      email: "john@test.com",
      phone: "2195551234",
      qrToken: "qr-test-token",
      vehicleYear: "2020",
      vehicleMake: "Ford",
      vehicleModel: "F-150",
      vehiclePlate: "ABC1234",
      licenseNumber: "D123456",
      licenseState: "Indiana",
    });
    emailMocks.sendDriverConfirmationEmail.mockResolvedValue(undefined);
  });

  it("marks a driver as paid and sends confirmation after a completed paid session", async () => {
    stripeMocks.constructEvent.mockReturnValue({
      id: "evt_paid_123",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_paid_123",
          payment_status: "paid",
          payment_intent: "pi_paid_123",
        },
      },
    });

    const app = makeApp();
    registerCustomRoutes(app as any);
    const handler = app.handler("/api/stripe/webhook");
    const res = makeResponse();

    await handler?.(
      { headers: { "stripe-signature": "sig_test" }, body: Buffer.from("{}") },
      res
    );

    expect(dbMocks.updateDriverPayment).toHaveBeenCalledWith("cs_paid_123", "pi_paid_123");
    expect(emailMocks.sendDriverConfirmationEmail).toHaveBeenCalledWith(
      expect.objectContaining({ email: "john@test.com", qrToken: "qr-test-token" })
    );
    expect(res.json).toHaveBeenCalledWith({ received: true });
  });

  it("does not mark a driver as paid while Stripe reports payment as pending", async () => {
    stripeMocks.constructEvent.mockReturnValue({
      id: "evt_pending_123",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_pending_123",
          payment_status: "unpaid",
          payment_intent: "pi_pending_123",
        },
      },
    });

    const app = makeApp();
    registerCustomRoutes(app as any);
    const handler = app.handler("/api/stripe/webhook");
    const res = makeResponse();

    await handler?.(
      { headers: { "stripe-signature": "sig_test" }, body: Buffer.from("{}") },
      res
    );

    expect(dbMocks.updateDriverPayment).not.toHaveBeenCalled();
    expect(emailMocks.sendDriverConfirmationEmail).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ received: true, paymentPending: true });
  });

  afterAll(() => {
    process.env.STRIPE_WEBHOOK_SECRET = originalWebhookSecret;
  });
});
