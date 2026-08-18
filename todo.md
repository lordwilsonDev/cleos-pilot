# Cleo's Professional Pilot — Project TODO

## Phase 1: Database & Dependencies
- [x] Drivers table schema in drizzle/schema.ts
- [x] Install jspdf, qrcode, stripe, multer packages
- [x] Push DB migrations

## Phase 2: Theme & Landing Page
- [x] Black/gold global theme in index.css
- [x] Landing page (Home.tsx) with "Begin Voice Onboarding" CTA
- [x] App routing for all pages

## Phase 3: Voice Onboarding Form (14 steps)
- [x] Step 1: Welcome
- [x] Step 2: Full Name
- [x] Step 3: Phone Number
- [x] Step 4: Email Address
- [x] Step 5: Driver License Number
- [x] Step 6: License State
- [x] Step 7: License Expiry
- [x] Step 8: Vehicle Type
- [x] Step 9: Vehicle Plate
- [x] Step 10: Vehicle Year/Make/Model
- [x] Step 11: Insurance Expiry
- [x] Step 12: Pilot Certification
- [x] Step 13: BIPA Consent
- [x] Step 14: Review & Confirm
- [x] Document upload (license, insurance, vehicle photo)
- [x] Web Speech API integration with manual fallback
- [x] Gold pulsing border on mic active
- [x] Progress bar

## Phase 4: Stripe Payment & Success Page
- [x] Stripe Checkout session creation ($150)
- [x] Stripe webhook handler (payment_status, approval_status update)
- [x] Success page with QR code display
- [x] PDF compliance document generation (jsPDF)
- [x] PDF includes QR code linking to verification page

## Phase 5: Public Driver Verification Page
- [x] Route: /verify/:token
- [x] DOT officer view (compliance status, driver info)
- [x] Business profile toggle view

## Phase 6: Admin Dashboard
- [x] Password-protected admin route
- [x] Driver cards with all columns
- [x] Search by name/email/phone
- [x] Filter by status (All / Pending / Approved / Rejected)
- [x] Approve / Reject actions
- [x] Download PDF per driver
- [x] View driver verify page link

## Phase 7: Server-Side & Notifications
- [x] tRPC procedures: createDriver, getDriver, listDrivers, updateDriverStatus, createCheckout
- [x] Stripe webhook server endpoint (/api/stripe/webhook)
- [x] File upload endpoint (/api/upload)
- [x] Owner notification on new driver submission
- [x] Owner notification on payment confirmation
- [x] File upload to S3 storage

## Phase 8: Tests & Delivery
- [x] Vitest tests for driver procedures (9 tests passing)
- [x] Checkpoint save

## Phase 9: Security & Email
- [x] Move admin password to ADMIN_PASSWORD env variable
- [x] Driver confirmation email after payment (QR + verify link)
- [x] Driver approval email notification when Cleo approves
- [x] tRPC sendEmail procedure using Resend/SMTP

## Phase 10: Admin Enhancements
- [x] Document viewer in admin (license/insurance/vehicle photos inline)
- [x] Bulk PDF export (zip of all approved drivers)
- [x] Analytics dashboard (revenue total, monthly signups, approval rate charts)

## Phase 11: Driver Features
- [x] Driver status check page (/status) — enter email to see application status
- [x] Driver renewal/re-onboarding flow (update docs + pay again)

## Phase 12: UI Polish
- [x] Waveform visualizer on mic (animated bars while speaking)
- [x] PWA manifest + service worker (Add to Home Screen)

## Phase 13: Branding Update
- [x] Upload Cleo's Professional Pilot branding image to CDN
- [x] Set branding image as landing page hero background

## Phase 14: Core Services Section
- [x] Research and define Cleo's core service offerings
- [x] Design and build Core Services section in Home.tsx (below hero)
- [x] Style with black/gold theme, icons, and responsive grid layout

## Phase 15: Stripe Payment Verification
- [x] Verify fixed $150 Stripe Checkout session configuration
- [x] Confirm checkout handoff from onboarding and renewal journeys
- [x] Confirm payment success and webhook status-update handling
- [x] Add or update automated Stripe payment-flow tests

## Phase 16: Vite Preview Connection Fix
- [x] Inspect Vite HMR configuration for managed-preview compatibility
- [x] Apply and validate a WebSocket connection fix for preview mode
- [x] Add regression coverage or configuration validation for the fix
