export interface ConfirmationEmailPayload {
  to: string;
  fullName: string;
  degreeTitle: string;
  university: string;
  graduationYear: string;
  categories: string[];
}

export async function sendPetitionConfirmationEmail(
  payload: ConfirmationEmailPayload
): Promise<{ sent: boolean; messageId?: string; error?: string }> {
  // Full Resend integration is wired in Stage 7
  console.log("Queued confirmation email for:", payload.to);
  return { sent: false, error: "Email service will be activated in Stage 7." };
}
