
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

/* ==========================================
   REQUEST VALIDATION
========================================== */

const schema = z.object({
  report: z.object({
    id: z.string(),
    createdAt: z.string().optional(),
    monthlySavings: z.number().finite().nonnegative(),
    annualSavings: z.number().finite().nonnegative(),
    totalCurrent: z.number().finite().nonnegative(),
    totalOptimized: z.number().finite().nonnegative(),
    lines: z.array(z.unknown()).min(1).max(100),
    levers: z.object({
      downgrade: z.number(),
      caching: z.number(),
      batch: z.number(),
      routing: z.number(),
      capacity: z.number(),
    }).optional(),
  }),

  email: z.string().trim().email().max(254),

  company: z.string().trim().max(120).optional(),
});

/* ==========================================
   HELPER FUNCTIONS
========================================== */

function money(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character] ?? character;
  });
}

/* ==========================================
   PROFESSIONAL EMAIL TEMPLATE
========================================== */

function createEmailTemplate({
  company,
  current,
  optimized,
  monthlySavings,
  annualSavings,
  reduction,
  reportUrl,
  workloadCount,
}: {
  company?: string;
  current: number;
  optimized: number;
  monthlySavings: number;
  annualSavings: number;
  reduction: number;
  reportUrl: string;
  workloadCount: number;
}) {
  const greeting = company
    ? `Hello ${escapeHtml(company)} team,`
    : "Hello there,";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport"
        content="width=device-width, initial-scale=1.0">
  <title>Your TokenWise Cost Report</title>
</head>

<body style="
  margin:0;
  padding:0;
  background:#f5f6f3;
  font-family:Arial,Helvetica,sans-serif;
  color:#17231f;
">

<table role="presentation"
       width="100%"
       cellspacing="0"
       cellpadding="0"
       style="background:#f5f6f3;">

<tr>
<td align="center" style="padding:30px 12px;">

<table role="presentation"
       width="100%"
       cellspacing="0"
       cellpadding="0"
       style="
         max-width:600px;
         background:#ffffff;
         border:1px solid #dce2dc;
         border-radius:14px;
         overflow:hidden;
       ">

<!-- HEADER -->

<tr>
<td style="
  padding:25px 30px;
  background:#f8f9f6;
  border-bottom:1px solid #dce2dc;
">

  <span style="
    display:inline-block;
    background:#0c6652;
    color:#ffffff;
    border-radius:8px;
    padding:8px 12px;
    font-size:20px;
    font-weight:bold;
  ">T</span>

  <span style="
    font-size:23px;
    font-weight:bold;
    color:#17231f;
    margin-left:8px;
  ">tokenwise</span>

</td>
</tr>

<!-- INTRODUCTION -->

<tr>
<td style="padding:35px 30px 15px;">

  <p style="
    margin:0 0 14px;
    font-size:10px;
    letter-spacing:2px;
    color:#0c6652;
    font-weight:bold;
  ">
    YOUR PERSONALIZED COST AUDIT
  </p>

  <h1 style="
    font-size:34px;
    line-height:1.2;
    letter-spacing:-1.5px;
    margin:0 0 20px;
    color:#17231f;
  ">
    Smarter AI.<br>
    <span style="color:#0c6652;">
      Lower costs.
    </span>
  </h1>

  <p style="font-size:15px;line-height:1.8;">
    ${greeting}
  </p>

  <p style="
    font-size:14px;
    color:#68756f;
    line-height:1.8;
  ">
    Thank you for using TokenWise.
    Your personalized LLM cost optimization report
    is ready. Discover how you could reduce AI
    expenses while meeting your workload requirements.
  </p>

</td>
</tr>

<!-- SAVINGS HIGHLIGHT -->

<tr>
<td style="padding:10px 30px 25px;">

<table role="presentation"
       width="100%"
       cellpadding="0"
       cellspacing="0"
       style="
         background:#0c6652;
         border-radius:12px;
       ">

<tr>
<td style="padding:30px 24px;">

  <p style="
    color:#c5ded4;
    font-size:10px;
    letter-spacing:1.5px;
    margin:0 0 12px;
  ">
    POTENTIAL ANNUAL SAVINGS
  </p>

  <h2 style="
    color:#ffffff;
    font-size:38px;
    line-height:1.2;
    margin:0 0 12px;
    overflow-wrap:anywhere;
  ">
    ${money(annualSavings)}
  </h2>

  <p style="
    color:#c7f36a;
    font-size:20px;
    font-weight:bold;
    margin:0;
  ">
    ${reduction.toFixed(1)}% estimated cost reduction
  </p>

</td>
</tr>
</table>

</td>
</tr>

<!-- COST BREAKDOWN -->

<tr>
<td style="padding:0 30px 25px;">

  <h3 style="
    font-size:18px;
    margin:0 0 20px;
  ">
    Your cost breakdown
  </h3>

  <table role="presentation"
         width="100%"
         cellpadding="0"
         cellspacing="0">

    <tr>
      <td style="
        padding:16px 0;
        border-bottom:1px solid #dce2dc;
        color:#68756f;
        font-size:13px;
      ">
        Current monthly spend
      </td>

      <td align="right" style="
        padding:16px 0;
        border-bottom:1px solid #dce2dc;
        font-size:17px;
        font-weight:bold;
      ">
        ${money(current)}
      </td>
    </tr>

    <tr>
      <td style="
        padding:16px 0;
        border-bottom:1px solid #dce2dc;
        color:#68756f;
        font-size:13px;
      ">
        Optimized monthly spend
      </td>

      <td align="right" style="
        padding:16px 0;
        border-bottom:1px solid #dce2dc;
        font-size:17px;
        font-weight:bold;
        color:#0c6652;
      ">
        ${money(optimized)}
      </td>
    </tr>

    <tr>
      <td style="
        padding:16px 0;
        border-bottom:1px solid #dce2dc;
        color:#68756f;
        font-size:13px;
      ">
        Estimated monthly savings
      </td>

      <td align="right" style="
        padding:16px 0;
        border-bottom:1px solid #dce2dc;
        font-size:17px;
        font-weight:bold;
        color:#0c6652;
      ">
        ${money(monthlySavings)}
      </td>
    </tr>

    <tr>
      <td style="
        padding:16px 0;
        color:#68756f;
        font-size:13px;
      ">
        Workloads analyzed
      </td>

      <td align="right" style="
        padding:16px 0;
        font-size:17px;
        font-weight:bold;
      ">
        ${workloadCount}
      </td>
    </tr>

  </table>

</td>
</tr>

<!-- REPORT BUTTON -->

<tr>
<td align="center" style="padding:10px 30px 30px;">

  <a href="${escapeHtml(reportUrl)}"
     style="
       display:inline-block;
       background:#0c6652;
       color:#ffffff;
       text-decoration:none;
       padding:17px 30px;
       border-radius:7px;
       font-size:15px;
       font-weight:bold;
     ">
    View my complete report &rarr;
  </a>

  <p style="
    color:#68756f;
    font-size:12px;
    line-height:1.7;
    margin-top:18px;
  ">
    Explore model recommendations, optimization
    opportunities and costs in 15 supported currencies.
  </p>

  <p style="
    font-size:11px;
    color:#68756f;
    word-break:break-all;
    line-height:1.7;
  ">
    If the button does not work, copy this link:<br>
    <a href="${escapeHtml(reportUrl)}"
       style="color:#0c6652;">
      ${escapeHtml(reportUrl)}
    </a>
  </p>

</td>
</tr>

<!-- DISCLAIMER -->

<tr>
<td style="padding:0 30px 30px;">

  <div style="
    background:#f0f5ef;
    border:1px solid #dce2dc;
    border-radius:8px;
    padding:18px;
  ">

    <p style="
      margin:0;
      color:#68756f;
      font-size:11px;
      line-height:1.8;
    ">
      All email amounts are displayed in USD.
      Your online report supports currency conversion.
      Savings are estimates based on workload inputs,
      model pricing and optimization assumptions.
      Actual costs may vary. Validate model quality
      before migrating production workloads.
    </p>

  </div>

</td>
</tr>

<!-- FOOTER -->

<tr>
<td align="center" style="
  padding:25px;
  background:#f8f9f6;
  border-top:1px solid #dce2dc;
">

  <p style="
    color:#0c6652;
    font-size:17px;
    font-weight:bold;
    margin:0 0 10px;
  ">
    tokenwise
  </p>

  <p style="
    color:#68756f;
    font-size:12px;
    margin:0 0 10px;
  ">
    Smarter models. Smarter spending.
  </p>

  <p style="
    color:#87928b;
    font-size:10px;
    line-height:1.7;
    margin:0;
  ">
    You received this email because you requested
    a TokenWise cost optimization report.
    <br><br>
    &copy; ${new Date().getFullYear()} TokenWise.
    All rights reserved.
  </p>

</td>
</tr>

</table>

</td>
</tr>
</table>

</body>
</html>
`;
}

/* ==========================================
   SAVE REPORT API
========================================== */

export async function POST(req: NextRequest) {
  try {
    /* Validate request */

    const body = schema.parse(await req.json());

    /* Environment variables */

    const supabaseUrl = process.env.SUPABASE_URL;

    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    const resendKey = process.env.RESEND_API_KEY;

    const resendFrom = process.env.RESEND_FROM;

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000"
    ).replace(/\/+$/, "");

    /* Check database configuration */

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        {
          error: "Persistent storage is not configured.",
        },
        { status: 503 }
      );
    }

    /* Generate unique report ID */

    const id = crypto.randomUUID();

    const reportUrl = `${appUrl}/report/${id}`;

    /* Calculate savings summary */

    const current = body.report.totalCurrent;

    const optimized = body.report.totalOptimized;

    const monthlySavings = Math.max(
      0,
      current - optimized
    );

    const annualSavings = monthlySavings * 12;

    const reduction =
      current > 0
        ? (monthlySavings / current) * 100
        : 0;

    /* Prepare database record */

    const clean = {
      id,
      created_at: new Date().toISOString(),

      report: {
        ...body.report,
        id,
        createdAt: new Date().toISOString(),
        monthlySavings,
        annualSavings,
      },

      email: body.email,

      company: body.company || null,
    };

    /* Store report in Supabase */

    const databaseResponse = await fetch(
      `${supabaseUrl}/rest/v1/reports`,
      {
        method: "POST",

        headers: {
          apikey: supabaseKey,

          ...(supabaseKey.startsWith("sb_secret_")
            ? {}
            : {
                Authorization: `Bearer ${supabaseKey}`,
              }),

          "Content-Type": "application/json",

          Prefer: "return=minimal",
        },

        body: JSON.stringify(clean),
      }
    );

    if (!databaseResponse.ok) {
      console.error(
        "Supabase report storage failed:",
        databaseResponse.status
      );

      return NextResponse.json(
        {
          error:
            "Could not store report. Check the Supabase table and permissions.",
        },
        { status: 502 }
      );
    }

    /* ==========================================
       SEND REPORT EMAIL
    ========================================== */

    let emailSent = false;

    let emailStatus = "not_configured";

    if (resendKey && resendFrom) {
      const controller = new AbortController();

      const timeout = setTimeout(
        () => controller.abort(),
        15000
      );

      try {
        const html = createEmailTemplate({
          company: body.company,
          current,
          optimized,
          monthlySavings,
          annualSavings,
          reduction,
          reportUrl,
          workloadCount: body.report.lines.length,
        });

        const emailResponse = await fetch(
          "https://api.resend.com/emails",
          {
            method: "POST",

            signal: controller.signal,

            headers: {
              Authorization: `Bearer ${resendKey}`,

              "Content-Type": "application/json",

              "Idempotency-Key": `tokenwise-report-${id}`,
            },

            body: JSON.stringify({
              from: resendFrom,

              to: [body.email],

              subject:
                "Your TokenWise cost optimization report",

              html,

              text: `
Your TokenWise cost optimization report

Current monthly spend: ${money(current)}

Optimized monthly spend: ${money(optimized)}

Estimated monthly savings: ${money(monthlySavings)}

Estimated annual savings: ${money(annualSavings)}

Estimated cost reduction: ${reduction.toFixed(1)}%

View your complete report:
${reportUrl}

All amounts are in USD.
Actual savings may vary.

Thank you for using TokenWise.
              `.trim(),
            }),
          }
        );

        if (emailResponse.ok) {
          emailSent = true;

          emailStatus = "accepted";

          console.log(
            "TokenWise report email accepted by Resend."
          );
        } else {
          emailStatus = "failed";

          console.error(
            "Resend email request failed:",
            emailResponse.status
          );
        }
      } catch (emailError) {
        emailStatus = "failed";

        console.error(
          "TokenWise email delivery error:",
          emailError instanceof Error
            ? emailError.message
            : "Unknown email error"
        );
      } finally {
        clearTimeout(timeout);
      }
    }

    /* ==========================================
       SUCCESS RESPONSE
    ========================================== */

    return NextResponse.json({
      success: true,

      id,

      url: reportUrl,

      emailSent,

      emailStatus,

      message: emailSent
        ? "Report saved and email accepted for delivery."
        : "Report saved successfully. Email delivery is unavailable.",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid report or email information.",
        },
        { status: 400 }
      );
    }

    console.error(
      "TokenWise report API error:",
      error instanceof Error
        ? error.message
        : "Unknown error"
    );

    return NextResponse.json(
      {
        error: "Unable to save your report. Please try again.",
      },
      { status: 500 }
    );
  }
}
