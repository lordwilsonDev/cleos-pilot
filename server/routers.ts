import Stripe from "stripe";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { notifyOwner } from "./_core/notification";
import {
  createDriver,
  getDriverById,
  getDriverByQrToken,
  getDriverByStripeSession,
  listDrivers,
  updateDriverStatus,
  setDriverStripeSession,
  updateDriverPayment,
} from "./db";
import { storagePut } from "./storage";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2026-02-25.clover",
});

const ONBOARDING_PRICE_CENTS = 15000; // $150.00

// ─── Driver Router ────────────────────────────────────────────────────────────

const driverRouter = router({
  create: publicProcedure
    .input(
      z.object({
        fullName: z.string().min(2),
        phone: z.string().min(7),
        email: z.string().email(),
        licenseNumber: z.string().min(1),
        licenseState: z.string().min(2),
        licenseExpiry: z.string(),
        vehicleType: z.string().min(1),
        vehiclePlate: z.string().min(1),
        vehicleYear: z.string().min(4),
        vehicleMake: z.string().min(1),
        vehicleModel: z.string().min(1),
        insuranceExpiry: z.string(),
        pilotCertified: z.boolean(),
        bipaConsent: z.boolean(),
        documentUrls: z
          .object({
            licensePhoto: z.string().optional(),
            insuranceCard: z.string().optional(),
            vehiclePhoto: z.string().optional(),
          })
          .optional(),
      })
    )
    .mutation(async ({ input }) => {
      const driver = await createDriver({
        fullName: input.fullName,
        phone: input.phone,
        email: input.email,
        licenseNumber: input.licenseNumber,
        licenseState: input.licenseState,
        licenseExpiry: input.licenseExpiry as unknown as Date,
        vehicleType: input.vehicleType,
        vehiclePlate: input.vehiclePlate,
        vehicleYear: input.vehicleYear,
        vehicleMake: input.vehicleMake,
        vehicleModel: input.vehicleModel,
        insuranceExpiry: input.insuranceExpiry as unknown as Date,
        pilotCertified: input.pilotCertified,
        bipaConsent: input.bipaConsent,
        bipaConsentTimestamp: input.bipaConsent ? new Date() : null,
        documentUrls: input.documentUrls || null,
        paymentStatus: "pending",
        approvalStatus: "pending",
      });

      // Notify owner of new driver application
      try {
        await notifyOwner({
          title: `New Driver Application — ${driver.fullName}`,
          content: `Driver ${driver.fullName} (${driver.email}, ${driver.phone}) has submitted an onboarding application. Vehicle: ${driver.vehicleYear} ${driver.vehicleMake} ${driver.vehicleModel}. Payment pending.`,
        });
      } catch (e) {
        console.warn("Owner notification failed:", e);
      }

      return { id: driver.id, qrToken: driver.qrToken };
    }),

  createCheckout: publicProcedure
    .input(
      z.object({
        driverId: z.number(),
        email: z.string().email(),
        name: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const appUrl =
        process.env.APP_URL ||
        `${ctx.req.protocol}://${ctx.req.headers.host}`;

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        mode: "payment",
        customer_email: input.email,
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: "Pilot Car Driver Onboarding Fee",
                description: "One-time USDOT-compliant onboarding for Cleo's Professional Pilot LLC",
              },
              unit_amount: ONBOARDING_PRICE_CENTS,
            },
            quantity: 1,
          },
        ],
        metadata: {
          driverId: String(input.driverId),
          driverName: input.name,
          driverEmail: input.email,
        },
        success_url: `${appUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/onboard`,
      });

      await setDriverStripeSession(input.driverId, session.id);
      return { url: session.url! };
    }),

  getBySession: publicProcedure
    .input(z.object({ sessionId: z.string() }))
    .query(async ({ input }) => {
      const driver = await getDriverByStripeSession(input.sessionId);
      return driver || null;
    }),

  getByToken: publicProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ input }) => {
      const driver = await getDriverByQrToken(input.token);
      return driver || null;
    }),

  list: publicProcedure
    .input(
      z.object({
        search: z.string().optional(),
        approvalStatus: z.enum(["pending", "approved", "rejected"]).optional(),
        paymentStatus: z.enum(["pending", "paid", "failed"]).optional(),
      }).optional()
    )
    .query(async ({ input }) => {
      return listDrivers(input);
    }),

  updateStatus: publicProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["approved", "rejected"]),
      })
    )
    .mutation(async ({ input }) => {
      await updateDriverStatus(input.id, input.status);
      return { success: true };
    }),

  getById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const driver = await getDriverById(input.id);
      return driver || null;
    }),
});

// ─── App Router ───────────────────────────────────────────────────────────────

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  driver: driverRouter,
});

export type AppRouter = typeof appRouter;
