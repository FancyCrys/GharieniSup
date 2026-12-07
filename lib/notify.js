// Email notifications, sent from your Gmail account.
// Needs GMAIL_USER + GMAIL_APP_PASSWORD (a Google "App password").
// NOTIFY_EMAIL (optional) = where new-ticket alerts go; defaults to GMAIL_USER.

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const PRIORITY_LABEL = { high: "HIGH: immediate fix", medium: "Medium", low: "Low" };
const IDEA_PRIORITY_LABEL = { high: "High: would make a big difference", medium: "Medium", low: "Low: nice to have" };
const PRIORITY_COLOR = { high: "#b3261e", medium: "#a15c00", low: "#3d6b57" };

const useGmail = () => Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
const canSend = useGmail;

function defaultFrom() {
  return `"Gharieni Support" <${process.env.GMAIL_USER}>`;
}

export function notifyConfigured() {
  return Boolean(canSend() && (process.env.NOTIFY_EMAIL || process.env.GMAIL_USER));
}

export async function notifyNewTicket(ticket, origin) {
  if (!notifyConfigured()) return;

  const to = (process.env.NOTIFY_EMAIL || process.env.GMAIL_USER).split(",").map((s) => s.trim()).filter(Boolean);
  const from = defaultFrom();
  const adminUrl = `${origin}/admin`;
  const isIdea = ticket.type === "idea";
  const urgent = ticket.priority === "high" && !isIdea;

  const subject = `${urgent ? "🔴 URGENT " : isIdea ? "💡 Idea " : ""}#${ticket.id} [${ticket.sites.join(", ")}] ${ticket.comment
    .replace(/\s+/g, " ")
    .slice(0, 60)}${ticket.comment.length > 60 ? "…" : ""}`;

  const files = (ticket.attachments || [])
    .map((a) => `<li><a href="${esc(a.url)}">${esc(a.name)}</a></li>`)
    .join("");

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px;color:#1d1b18">
    <h2 style="margin:0 0 4px">${isIdea ? "New idea" : "New issue"} #${ticket.id}</h2>
    <p style="margin:0 0 16px;color:#6b655c">from ${esc(ticket.name)}${ticket.email ? ` (${esc(ticket.email)})` : ""}</p>
    <p style="margin:0 0 6px"><b>Priority:</b> <span style="color:${PRIORITY_COLOR[ticket.priority]};font-weight:bold">${isIdea ? IDEA_PRIORITY_LABEL[ticket.priority] : PRIORITY_LABEL[ticket.priority]}</span></p>
    <p style="margin:0 0 6px"><b>Website(s):</b> ${esc(ticket.sites.join(", "))}</p>
    ${ticket.pageUrl ? `<p style="margin:0 0 6px"><b>Page:</b> <a href="${esc(ticket.pageUrl)}">${esc(ticket.pageUrl)}</a></p>` : ""}
    <div style="margin:16px 0;padding:14px;background:#f5f2ec;border-radius:8px;white-space:pre-wrap">${esc(ticket.comment)}</div>
    ${files ? `<p style="margin:0 0 6px"><b>Attachments:</b></p><ul style="margin:0 0 16px">${files}</ul>` : ""}
    <a href="${esc(adminUrl)}" style="display:inline-block;background:#2f4a42;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold">Open dashboard</a>
  </div>`;

  const text = [
    `${isIdea ? "New idea" : "New issue"} #${ticket.id} from ${ticket.name}${ticket.email ? ` (${ticket.email})` : ""}`,
    `Priority: ${isIdea ? IDEA_PRIORITY_LABEL[ticket.priority] : PRIORITY_LABEL[ticket.priority]}`,
    `Website(s): ${ticket.sites.join(", ")}`,
    ticket.pageUrl ? `Page: ${ticket.pageUrl}` : null,
    "",
    ticket.comment,
    "",
    ...(ticket.attachments || []).map((a) => `Attachment: ${a.name} ${a.url}`),
    `Dashboard: ${adminUrl}`,
  ]
    .filter((l) => l !== null)
    .join("\n");

  await sendEmail({
    from,
    to,
    subject,
    html,
    text,
    ...(ticket.email ? { reply_to: ticket.email } : {}),
  });
}

async function sendEmail(payload) {
  return sendViaGmail(payload);
}

// Tells the person who submitted the ticket that it's been completed.
export async function notifyTicketClosed(ticket) {
  if (!ticket.email) return null;
  if (!canSend()) return { ok: false, error: "Email isn't set up (add GMAIL_USER + GMAIL_APP_PASSWORD in Vercel)." };

  const from = defaultFrom();
  const replyTo = (process.env.NOTIFY_EMAIL || process.env.GMAIL_USER || "").split(",").map((s) => s.trim()).filter(Boolean)[0];
  const firstName = String(ticket.name || "").trim().split(/\s+/)[0] || "there";
  const summary = ticket.comment.replace(/\s+/g, " ").slice(0, 300) + (ticket.comment.length > 300 ? "…" : "");

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px;color:#1d1b18">
    <div style="display:inline-block;background:#e6f0ea;color:#3d6b57;font-weight:bold;padding:4px 10px;border-radius:999px;font-size:13px">✓ Completed</div>
    <h2 style="margin:12px 0 8px">${ticket.type === "idea" ? `Your idea #${ticket.id} is now live` : `Your ticket #${ticket.id} has been closed`}</h2>
    <p style="margin:0 0 16px">Hi ${esc(firstName)},</p>
    <p style="margin:0 0 16px">${
      ticket.type === "idea"
        ? `Good news: your idea for <b>${esc(ticket.sites.join(", "))}</b> has been put in place. Thanks for helping make our websites better!`
        : `Good news: the change you requested for <b>${esc(ticket.sites.join(", "))}</b> has been completed and your ticket is now closed.`
    }</p>
    <p style="margin:0 0 6px;color:#6b655c;font-size:13px">Your request:</p>
    <div style="margin:0 0 16px;padding:14px;background:#f5f2ec;border-radius:8px;white-space:pre-wrap">${esc(summary)}</div>
    ${ticket.pageUrl ? `<p style="margin:0 0 16px"><b>Page:</b> <a href="${esc(ticket.pageUrl)}">${esc(ticket.pageUrl)}</a></p>` : ""}
    <p style="margin:0 0 16px">If something still isn't right, just reply to this email or submit a new ticket.</p>
    <p style="margin:0;color:#6b655c">Thanks,<br>Gharieni Web Support</p>
  </div>`;

  const text = [
    `Hi ${firstName},`,
    "",
    ticket.type === "idea"
      ? `Good news: your idea #${ticket.id} for ${ticket.sites.join(", ")} has been put in place. Thanks for helping make our websites better!`
      : `Your ticket #${ticket.id} for ${ticket.sites.join(", ")} has been completed and is now closed.`,
    "",
    "Your request:",
    summary,
    ticket.pageUrl ? `Page: ${ticket.pageUrl}` : null,
    "",
    "If something still isn't right, just reply to this email or submit a new ticket.",
    "",
    "Thanks,",
    "Gharieni Web Support",
  ]
    .filter((l) => l !== null)
    .join("\n");

  return sendEmail({
    from,
    to: [ticket.email],
    subject: ticket.type === "idea" ? `✓ Your idea #${ticket.id} is now live` : `✓ Ticket #${ticket.id} completed`,
    html,
    text,
    ...(replyTo ? { reply_to: replyTo } : {}),
  });
}

async function sendViaGmail({ from, to, subject, html, text, reply_to }) {
  try {
    const nodemailer = (await import("nodemailer")).default;
    const transport = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.GMAIL_USER, pass: String(process.env.GMAIL_APP_PASSWORD).replace(/\s+/g, "") },
    });
    await transport.sendMail({
      from,
      to: Array.isArray(to) ? to.join(", ") : to,
      subject,
      html,
      text,
      ...(reply_to ? { replyTo: reply_to } : {}),
    });
    return { ok: true };
  } catch (err) {
    console.error("[notify] Gmail failed:", err);
    const msg = /Invalid login|BadCredentials|535/i.test(String(err.message))
      ? "Gmail rejected the login. Check GMAIL_USER and that GMAIL_APP_PASSWORD is an App password."
      : String(err.message || err);
    return { ok: false, error: `Gmail: ${msg.slice(0, 300)}` };
  }
}

// Confirms to the submitter that their ticket was received.
export async function notifyTicketReceived(ticket) {
  if (!ticket.email || !canSend()) return null;

  const from = defaultFrom();
  const replyTo = (process.env.NOTIFY_EMAIL || process.env.GMAIL_USER || "").split(",").map((s) => s.trim()).filter(Boolean)[0];
  const firstName = String(ticket.name || "").trim().split(/\s+/)[0] || "there";
  const summary = ticket.comment.replace(/\s+/g, " ").slice(0, 300) + (ticket.comment.length > 300 ? "…" : "");
  const isIdea = ticket.type === "idea";
  const prio = (isIdea
    ? { high: "High", medium: "Medium", low: "Low" }
    : { high: "High (immediate fix)", medium: "Medium", low: "Low" })[ticket.priority] || ticket.priority;

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px;color:#1d1b18">
    <div style="display:inline-block;background:#f5f2ec;color:#2f4a42;font-weight:bold;padding:4px 10px;border-radius:999px;font-size:13px">${isIdea ? "Idea received" : "Ticket received"}</div>
    <h2 style="margin:12px 0 8px">${isIdea ? `Thanks for your idea #${ticket.id}` : `We've got your ticket #${ticket.id}`}</h2>
    <p style="margin:0 0 16px">Hi ${esc(firstName)},</p>
    <p style="margin:0 0 16px">${
      isIdea
        ? "Thanks for sharing this. Your idea has been passed to the web team and we'll review it. If we put it in place, you'll get another email."
        : "Thanks for reporting this. Your request has been logged and the web team will look at it. You'll get another email when it's done."
    }</p>
    <p style="margin:0 0 6px"><b>Website(s):</b> ${esc(ticket.sites.join(", "))}</p>
    <p style="margin:0 0 16px"><b>Priority:</b> ${esc(prio)}</p>
    <p style="margin:0 0 6px;color:#6b655c;font-size:13px">Your request:</p>
    <div style="margin:0 0 16px;padding:14px;background:#f5f2ec;border-radius:8px;white-space:pre-wrap">${esc(summary)}</div>
    <p style="margin:0 0 16px">Need to add something? Just reply to this email.</p>
    <p style="margin:0;color:#6b655c">Thanks,<br>Gharieni Web Support</p>
  </div>`;

  const text = [
    `Hi ${firstName},`,
    "",
    isIdea
      ? `Thanks for sharing this. Your idea #${ticket.id} has been passed to the web team and we'll review it. If we put it in place, you'll get another email.`
      : `Thanks for reporting this. Your ticket #${ticket.id} has been logged and the web team will look at it. You'll get another email when it's done.`,
    "",
    `Website(s): ${ticket.sites.join(", ")}`,
    `Priority: ${prio}`,
    "",
    "Your request:",
    summary,
    "",
    "Need to add something? Just reply to this email.",
    "",
    "Thanks,",
    "Gharieni Web Support",
  ].join("\n");

  return sendEmail({
    from,
    to: [ticket.email],
    subject: isIdea ? `Thanks for your idea #${ticket.id}` : `We've received your ticket #${ticket.id}`,
    html,
    text,
    ...(replyTo ? { reply_to: replyTo } : {}),
  });
}
