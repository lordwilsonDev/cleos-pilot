/**
 * Email helper for driver notifications.
 * Uses the built-in Manus notification system to alert the owner,
 * and logs driver-facing emails to the console (extend with Resend/SendGrid as needed).
 */
import { notifyOwner } from "./_core/notification";

export interface DriverEmailData {
  fullName: string;
  email: string;
  phone: string;
  qrToken: string;
  verifyUrl: string;
  vehicleYear: string;
  vehicleMake: string;
  vehicleModel: string;
  vehiclePlate: string;
  licenseNumber: string;
  licenseState: string;
}

/**
 * Notify owner when a driver completes payment and onboarding.
 * Also logs the driver confirmation email content.
 */
export async function sendDriverConfirmationEmail(data: DriverEmailData): Promise<void> {
  const confirmationContent = `
Driver Onboarding Confirmation

Dear ${data.fullName},

Thank you for completing your onboarding with Cleo's Professional Pilot LLC!

Your payment of $150 has been received and your compliance document is ready.

DRIVER DETAILS:
• Name: ${data.fullName}
• Phone: ${data.phone}
• License: ${data.licenseNumber} (${data.licenseState})
• Vehicle: ${data.vehicleYear} ${data.vehicleMake} ${data.vehicleModel}
• Plate: ${data.vehiclePlate}

VERIFICATION LINK:
${data.verifyUrl}

Save this link — DOT officers and clients can scan your QR code or visit this link to verify your compliance status.

Questions? Call Cleo: 219-290-2986

— Cleo's Professional Pilot LLC
  Gary, Indiana
  Powered by Black Swan Labs
`.trim();

  // Notify owner with driver confirmation details
  await notifyOwner({
    title: `✅ Driver Confirmed — ${data.fullName}`,
    content: `${data.fullName} (${data.email}) has completed onboarding and payment.\n\nVerify: ${data.verifyUrl}\n\nVehicle: ${data.vehicleYear} ${data.vehicleMake} ${data.vehicleModel} (${data.vehiclePlate})`,
  });

  // Log driver email (extend with Resend/SendGrid to actually send)
  console.log(`[Email] Driver confirmation for ${data.email}:\n${confirmationContent}`);
}

/**
 * Notify owner when a driver is approved, and log the driver approval email.
 */
export async function sendDriverApprovalEmail(data: {
  fullName: string;
  email: string;
  verifyUrl: string;
}): Promise<void> {
  await notifyOwner({
    title: `🎉 Driver Approved — ${data.fullName}`,
    content: `${data.fullName} (${data.email}) has been approved.\n\nVerify link: ${data.verifyUrl}`,
  });

  console.log(`[Email] Approval notification for ${data.email}: Your application has been approved! Verify: ${data.verifyUrl}`);
}
