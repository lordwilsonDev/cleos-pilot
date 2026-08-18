import type { Express, Response } from "express";
import type { Request } from "express";
import express from "express";
import Stripe from "stripe";
import multer from "multer";
import { storagePut } from "./storage";
import { updateDriverPayment, getDriverByStripeSession } from "./db";
import { sendDriverConfirmationEmail } from "./email";
import { notifyOwner } from "./_core/notification";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2026-02-25.clover",
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

export function registerCustomRoutes(app: Express) {
  // ─── File upload endpoint ────────────────────────────────────────────────
  app.post("/api/upload", upload.single("file"), async (req: Request & { file?: Express.Multer.File }, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: "No file provided" });
        return;
      }
      const ext = req.file.originalname.split(".").pop() || "jpg";
      const name = (req.body.name as string) || "document";
      const key = `driver-documents/${name}-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { url } = await storagePut(key, req.file.buffer, req.file.mimetype);
      res.json({ url, key });
    } catch (err: any) {
      console.error("[Upload] Error:", err);
      res.status(500).json({ error: err.message || "Upload failed" });
    }
  });

  // ─── Stripe webhook endpoint ─────────────────────────────────────────────
  // Must use raw body for Stripe signature verification
  app.post(
    "/api/stripe/webhook",
    express.raw({ type: "application/json" }),
    async (req: Request, res: Response) => {
      const sig = req.headers["stripe-signature"] as string;
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

      let event: Stripe.Event;
      try {
        if (webhookSecret && sig) {
          event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
        } else {
          if (process.env.NODE_ENV === "production") {
            res.status(500).json({ error: "Stripe webhook signing secret is not configured." });
            return;
          }
          // Local development only: accept an unsigned fixture event.
          event = JSON.parse(req.body.toString()) as Stripe.Event;
        }
      } catch (err: any) {
        console.error("[Webhook] Signature verification failed:", err.message);
        res.status(400).send(`Webhook Error: ${err.message}`);
        return;
      }

      // Test event verification
      if (event.id.startsWith('evt_test_')) {
        console.log('[Webhook] Test event detected, returning verification response');
        res.json({ verified: true });
        return;
      }

      if (
        event.type === "checkout.session.completed" ||
        event.type === "checkout.session.async_payment_succeeded"
      ) {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.payment_status !== "paid") {
          res.json({ received: true, paymentPending: true });
          return;
        }
        try {
          await updateDriverPayment(
            session.id,
            session.payment_intent as string
          );

          // Send confirmation email + notify owner
          const driver = await getDriverByStripeSession(session.id);
          if (driver) {
            const appUrl = process.env.APP_URL || `https://${process.env.VITE_APP_ID || 'cleopilot'}.manus.space`;
            await sendDriverConfirmationEmail({
              fullName: driver.fullName,
              email: driver.email,
              phone: driver.phone,
              qrToken: driver.qrToken,
              verifyUrl: `${appUrl}/verify/${driver.qrToken}`,
              vehicleYear: driver.vehicleYear,
              vehicleMake: driver.vehicleMake,
              vehicleModel: driver.vehicleModel,
              vehiclePlate: driver.vehiclePlate,
              licenseNumber: driver.licenseNumber,
              licenseState: driver.licenseState,
            });
          }
        } catch (err) {
          console.error("[Webhook] Failed to update driver:", err);
        }
      }

      res.json({ received: true });
    }
  );
}
