import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { INDIAN_FOUNDERS, INDIAN_STARTUPS } from "@/data/indianStartups";
import { computeInferredEmail } from "@/lib/matcher";
import { readWorkspace, writeWorkspace } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      founderId: string;
      recipientTestEmail: string;
      subject: string;
      emailBody: string;
      senderName?: string;
      attachmentName?: string;
      mode?: "ethereal" | "smtp";
    };

    const testRecipient = (body.recipientTestEmail || "").trim();
    if (!testRecipient || !testRecipient.includes("@")) {
      return NextResponse.json(
        { error: "Please enter your own email address for safe test delivery." },
        { status: 400 }
      );
    }

    const workspace = await readWorkspace();
    const founder = INDIAN_FOUNDERS.find((f) => f.id === body.founderId);
    const startup = founder ? INDIAN_STARTUPS.find((s) => s.id === founder.startupId) : undefined;

    // Hard safety guard: never allow sending to any real founder domain/inferred address
    if (founder && startup) {
      const inferred = computeInferredEmail(founder, startup.domain);
      const blockedSet = new Set(
        [inferred.primary, ...inferred.alternatives].map((e) => e.toLowerCase())
      );
      if (blockedSet.has(testRecipient.toLowerCase()) || testRecipient.toLowerCase().endsWith(`@${startup.domain.toLowerCase()}`)) {
        return NextResponse.json(
          {
            error:
              "Safety Guard Triggered: Assignment mode strictly blocks sending to real startup founder addresses. Enter your own personal inbox to test.",
          },
          { status: 403 }
        );
      }
    }

    const useCustomSmtp =
      body.mode === "smtp" &&
      Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

    let previewUrl: string | undefined;
    let deliveryChannel = "Ethereal Test Inbox (Zero-Config SMTP)";
    let messageId = "";

    const formattedText = `${body.emailBody}

---
[Assignment Safe Test Send]
Intended Recipient: ${founder ? `${founder.name} (${startup?.name})` : "Founder"}
Test Delivered To: ${testRecipient}
${body.attachmentName ? `Attached CV: ${body.attachmentName}` : ""}`;

    if (useCustomSmtp) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT || 587) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      const info = await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: testRecipient,
        subject: `[TEST] ${body.subject}`,
        text: formattedText,
      });
      messageId = info.messageId;
      deliveryChannel = `Custom SMTP (${process.env.SMTP_HOST})`;
    } else {
      // Zero-config free Ethereal test SMTP — delivers a real MIME message with a live web preview URL
      const testAccount = await nodemailer.createTestAccount();
      const transporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      const senderLabel =
        body.senderName?.trim() || workspace.candidate.fullName.trim() || "CET Candidate";
      const info = await transporter.sendMail({
        from: `"${senderLabel} (Test)" <${testAccount.user}>`,
        to: testRecipient,
        subject: `[TEST] ${body.subject}`,
        text: formattedText,
      });
      messageId = info.messageId;
      previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
    }

    const now = new Date().toISOString();
    const existingRecord = workspace.outreach[body.founderId];
    const updatedOutreach = {
      founderId: body.founderId,
      status: "Test Sent" as const,
      notes: existingRecord?.notes || "",
      lastActionAt: now,
      testSentTo: testRecipient,
      previewUrl,
      followUpDay: existingRecord?.followUpDay || (7 as const),
      history: [
        ...(existingRecord?.history || []),
        {
          timestamp: now,
          action: "Test email sent to self",
          detail: `${deliveryChannel} -> ${testRecipient}`,
        },
      ],
    };

    await writeWorkspace({
      ...workspace,
      outreach: {
        ...workspace.outreach,
        [body.founderId]: updatedOutreach,
      },
      drafts: {
        ...workspace.drafts,
        [body.founderId]: {
          founderId: body.founderId,
          templateKey: workspace.drafts[body.founderId]?.templateKey || "cold-general",
          subject: body.subject,
          body: body.emailBody,
          groundingHooks: workspace.drafts[body.founderId]?.groundingHooks || [],
          updatedAt: now,
        },
      },
    });

    return NextResponse.json({
      success: true,
      messageId,
      previewUrl,
      deliveryChannel,
      outreach: updatedOutreach,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Test send failed: ${error.message}`
            : "Failed to send test email",
      },
      { status: 500 }
    );
  }
}
