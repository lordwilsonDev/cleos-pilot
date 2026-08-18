import Stripe from "stripe";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { ENV } from "./_core/env";
import { notifyOwner } from "./_core/notification";
import { sendDriverApprovalEmail } from "./email";
import {
  createDriver,
  getDriverById,
  getDriverByEmail,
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
      if (!process.env.STRIPE_SECRET_KEY) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Payments are not configured yet. Please contact Cleo for assistance.",
        });
      }

      const driver = await getDriverById(input.driverId);
      if (!driver) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Driver application not found." });
      }

      if (driver.email.trim().toLowerCase() !== input.email.trim().toLowerCase()) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Checkout details do not match this driver application.",
        });
      }

      const appUrl =
        process.env.APP_URL ||
        `${ctx.req.protocol}://${ctx.req.headers.host}`;

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        mode: "payment",
        customer_email: driver.email,
        client_reference_id: String(driver.id),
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
          driverId: String(driver.id),
          driverName: driver.fullName,
          driverEmail: driver.email,
          paymentPurpose: "driver_onboarding",
        },
        success_url: `${appUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/onboard`,
      });

      await setDriverStripeSession(driver.id, session.id);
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
    .mutation(async ({ ctx, input }) => {
      await updateDriverStatus(input.id, input.status);
      // Send approval email notification
      if (input.status === "approved") {
        const driver = await getDriverById(input.id);
        if (driver) {
          const appUrl = process.env.APP_URL || `${ctx.req.protocol}://${ctx.req.headers.host}`;
          await sendDriverApprovalEmail({
            fullName: driver.fullName,
            email: driver.email,
            verifyUrl: `${appUrl}/verify/${driver.qrToken}`,
          }).catch(console.warn);
        }
      }
      return { success: true };
    }),

  getById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const driver = await getDriverById(input.id);
      return driver || null;
    }),

  getByEmail: publicProcedure
    .input(z.object({ email: z.string().email() }))
    .query(async ({ input }) => {
      const driver = await getDriverByEmail(input.email);
      return driver || null;
    }),
});

// ─── Admin Router ────────────────────────────────────────────────────────────

const adminRouter = router({
  verifyPassword: publicProcedure
    .input(z.object({ password: z.string() }))
    .mutation(({ input }) => {
      const correct = ENV.adminPassword;
      if (input.password !== correct) {
        throw new Error("Invalid password");
      }
      return { success: true };
    }),

  sendApprovalEmail: publicProcedure
    .input(z.object({ driverId: z.number() }))
    .mutation(async ({ input }) => {
      const driver = await getDriverById(input.driverId);
      if (!driver) throw new Error("Driver not found");
      // Notify owner that approval was sent
      await notifyOwner({
        title: `Driver Approved — ${driver.fullName}`,
        content: `You approved ${driver.fullName} (${driver.email}). Their verify link: ${process.env.APP_URL || ''}/verify/${driver.qrToken}`,
      });
      return { success: true };
    }),

  getStats: publicProcedure.query(async () => {
    const all = await listDrivers({});
    const now = new Date();
    const thisMonth = all.filter(d => {
      const created = new Date(d.createdAt);
      return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
    });
    const paid = all.filter(d => d.paymentStatus === 'paid');
    const approved = all.filter(d => d.approvalStatus === 'approved');
    const rejected = all.filter(d => d.approvalStatus === 'rejected');
    const pending = all.filter(d => d.approvalStatus === 'pending');

    // Monthly breakdown (last 6 months)
    const monthly: { month: string; signups: number; revenue: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const m = d.getMonth();
      const y = d.getFullYear();
      const label = d.toLocaleString('default', { month: 'short', year: '2-digit' });
      const inMonth = all.filter(dr => {
        const c = new Date(dr.createdAt);
        return c.getMonth() === m && c.getFullYear() === y;
      });
      monthly.push({
        month: label,
        signups: inMonth.length,
        revenue: inMonth.filter(dr => dr.paymentStatus === 'paid').length * 150,
      });
    }

    return {
      total: all.length,
      thisMonth: thisMonth.length,
      totalRevenue: paid.length * 150,
      approvedCount: approved.length,
      rejectedCount: rejected.length,
      pendingCount: pending.length,
      approvalRate: all.length > 0 ? Math.round((approved.length / all.length) * 100) : 0,
      monthly,
    };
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
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;
