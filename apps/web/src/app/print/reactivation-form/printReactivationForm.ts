interface ReactivationFormAgent {
  fullName: string;
  agentCode: string;
  level: string;
  branchName?: string;
}

/*
 * Prevent agent information from being
 * interpreted as HTML.
 */
function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function printReactivationForm(
  agent: ReactivationFormAgent
) {
  const printWindow = window.open(
    "",
    "_blank",
    "width=900,height=1000"
  );

  if (!printWindow) {
    throw new Error(
      "Unable to open print window. Please allow pop-ups."
    );
  }

  const currentDate = new Intl.DateTimeFormat(
    "en-US",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "Asia/Manila",
    }
  ).format(new Date());

  const fullName = escapeHtml(agent.fullName);
  const agentCode = escapeHtml(agent.agentCode);
  const level = escapeHtml(agent.level);

  const branchName = escapeHtml(
    agent.branchName || "________________"
  );

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />

        <title>
          Agent Reactivation Request - ${agentCode}
        </title>

        <style>
          @page {
            size: A4;
            margin: 18mm;
          }

          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            font-family: Arial, sans-serif;
            font-size: 12px;
            line-height: 1.6;
            color: #111827;
          }

          .header {
            text-align: center;
            border-bottom: 2px solid #112959;
            padding-bottom: 14px;
          }

          .company-name {
            font-size: 19px;
            font-weight: bold;
            color: #112959;
          }

          .system-name {
            font-size: 11px;
            color: #64748b;
          }

          .document-title {
            text-align: center;
            font-size: 18px;
            font-weight: bold;
            margin: 22px 0;
            color: #112959;
          }

          .date {
            margin-bottom: 18px;
          }

          .agent-information {
            border: 1px solid #9ca3af;
            padding: 14px;
            margin-bottom: 22px;
          }

          .section-title {
            font-weight: bold;
            font-size: 12px;
            margin-bottom: 10px;
          }

          .information-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
          }

          .field-label {
            font-size: 11px;
            color: #64748b;
          }

          .field-value {
            font-weight: bold;
            font-size: 13px;
          }

          .letter-content {
            margin-bottom: 18px;
            text-align: justify;
          }

          .reason-line {
            height: 28px;
            border-bottom: 1px solid #9ca3af;
          }

          .signature-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            margin-top: 55px;
            margin-bottom: 28px;
          }

          .signature {
            text-align: center;
            border-top: 1px solid #111827;
            padding-top: 5px;
          }

          .signature-name {
            font-weight: bold;
          }

          .signature-label {
            font-size: 10px;
            color: #475569;
          }

          .admin-section {
            border: 1px solid #9ca3af;
            padding: 14px;
            break-inside: avoid;
          }

          .admin-options {
            display: flex;
            gap: 30px;
            margin: 10px 0;
          }

          .checkbox {
            display: inline-block;
            width: 12px;
            height: 12px;
            border: 1px solid #111827;
            margin-right: 5px;
            vertical-align: middle;
          }

          .footer {
            margin-top: 18px;
            text-align: center;
            font-size: 10px;
            color: #64748b;
          }

          @media print {
            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
        </style>
      </head>

      <body>

        <!-- HEADER -->
        <div class="header">
          <div class="company-name">
            JAMERO GROUP OF COMPANIES
          </div>

          <div class="system-name">
            Agent Tracker Management System
          </div>
        </div>

        <!-- TITLE -->
        <div class="document-title">
          AGENT REACTIVATION REQUEST
        </div>

        <div class="date">
          <strong>Date:</strong> ${currentDate}
        </div>

        <!-- AGENT INFORMATION -->
        <div class="agent-information">

          <div class="section-title">
            AGENT INFORMATION
          </div>

          <div class="information-grid">

            <div>
              <div class="field-label">
                Agent Name
              </div>

              <div class="field-value">
                ${fullName}
              </div>
            </div>

            <div>
              <div class="field-label">
                Agent Code
              </div>

              <div class="field-value">
                ${agentCode}
              </div>
            </div>

            <div>
              <div class="field-label">
                Agent Level
              </div>

              <div class="field-value">
                ${level}
              </div>
            </div>

            <div>
              <div class="field-label">
                Branch
              </div>

              <div class="field-value">
                ${branchName}
              </div>
            </div>

          </div>
        </div>

        <!-- FORMAL REQUEST -->
        <div class="letter-content">

          <p>To the Management:</p>

          <p>
            I hereby formally request the
            reactivation of my agent account.
            I wish to resume my activities
            as an authorized agent of the company.
          </p>

          <strong>
            Reason for Reactivation:
          </strong>

          <div class="reason-line"></div>
          <div class="reason-line"></div>
          <div class="reason-line"></div>
          <div class="reason-line"></div>

          <p>
            I understand that this request is
            subject to management review and
            approval. Upon approval, I agree
            to comply with the applicable
            company policies and agent
            maintenance requirements.
          </p>

        </div>

        <!-- SIGNATURES -->
        <div class="signature-grid">

          <div class="signature">

            <div class="signature-name">
              ${fullName}
            </div>

            <div class="signature-label">
              Agent's Signature Over Printed Name
            </div>

          </div>

          <div class="signature">

            <div class="signature-name">
              Branch Representative
            </div>

            <div class="signature-label">
              Signature Over Printed Name
            </div>

          </div>

        </div>

        <!-- ADMIN APPROVAL -->
        <div class="admin-section">

          <div class="section-title">
            FOR ADMINISTRATIVE USE ONLY
          </div>

          <div class="admin-options">

            <div>
              <span class="checkbox"></span>
              Approved
            </div>

            <div>
              <span class="checkbox"></span>
              Disapproved
            </div>

          </div>

          <div>
            <strong>Remarks:</strong>
          </div>

          <div class="reason-line"></div>

          <div
            class="signature-grid"
            style="margin-bottom: 0;"
          >

            <div class="signature">
              Approved By
            </div>

            <div class="signature">
              Date
            </div>

          </div>

        </div>

        <div class="footer">
          Agent Reactivation Request Form
        </div>

      </body>
    </html>
  `);

  printWindow.document.close();

  printWindow.focus();

  printWindow.print();
}