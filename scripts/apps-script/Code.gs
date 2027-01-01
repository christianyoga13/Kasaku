/**
 * Kasaku — Google Apps Script Email Collector & Supabase Keep-Alive
 *
 * Script Properties yang wajib diisi (Project Settings -> Script Properties):
 * - KASAKU_SUPABASE_URL   : https://<project-ref>.supabase.co
 * - KASAKU_INGEST_TOKEN   : token API dengan scope "ingest" dari /settings/tokens
 *
 * JANGAN PERNAH menaruh SUPABASE_SERVICE_ROLE_KEY di Apps Script ini.
 */

const PROCESSED_LABEL_NAME = "expense-processed";
const MAX_EMAILS_PER_RUN = 20;

// Sesuaikan daftar pengirim email bank/e-wallet yang kamu pakai (whitelist saja, bukan seluruh inbox)
const BANK_SENDERS = [
  "wondr@bni.co.id",
  "noreply@jago.com",
  "bca@bca.co.id",
  "noreply@bankmandiri.co.id",
  "noreply@mandiri.co.id",
  "cs@seabank.co.id",
  "halo@bcadigital.co.id",
  "no-reply@gojek.com",
  "noreply@ovo.id",
  "noreply@dana.id",
];

const OTP_REGEX =
  /\b(otp|one[-\s]?time\s+password|kode\s+verifikasi|jangan\s+berikan\s+kode|kode\s+rahasia|verification\s+code)\b/i;

const TX_INTENT_REGEX =
  /(transaksi\s+berhasil|transfer\s+berhasil|pembayaran\s+berhasil|top[\s-]?up\s+berhasil|bukti\s+(transaksi|transfer|pembayaran)|notifikasi\s+(transaksi|transfer|pembayaran)|internet\s+transaction\s+journal|you\s+just\s+made\s+a\s+transaction|you\s+have\s+made\s+a\s+payment|transaction\s+status\s*[:\-]?\s*successful|status\s*:\s*successful|berhasil\s+(diproses|diterima|dikirim)|dana\s+masuk|transfer\s+masuk)/i;

function getConfig_() {
  const props = PropertiesService.getScriptProperties();
  const baseUrl = (props.getProperty("KASAKU_SUPABASE_URL") || "").replace(/\/+$/, "");
  const token = (props.getProperty("KASAKU_INGEST_TOKEN") || "").trim();
  const accountPrefix = (props.getProperty("KASAKU_ACCOUNT_PREFIX") || "").trim();

  if (!baseUrl || !token) {
    throw new Error(
      "Lengkapi Script Properties KASAKU_SUPABASE_URL dan KASAKU_INGEST_TOKEN terlebih dahulu."
    );
  }
  return { baseUrl, token, accountPrefix };
}

function cleanBodyText_(msg) {
  const html = msg.getBody() || "";
  const raw = html.trim() ? html : msg.getPlainBody() || "";
  return raw
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 6000);
}

function getOrCreateLabel_(name) {
  return GmailApp.getUserLabelByName(name) || GmailApp.createLabel(name);
}

/**
 * Pasang Time-Driven Trigger: tiap 5 menit.
 */
function pollBankEmails() {
  const { baseUrl, token, accountPrefix } = getConfig_();
  const processedLabel = getOrCreateLabel_(PROCESSED_LABEL_NAME);

  const senderQuery = BANK_SENDERS.map((addr) => `from:${addr}`).join(" OR ");
  const query = `(${senderQuery}) -label:${PROCESSED_LABEL_NAME} newer_than:7d`;

  const threads = GmailApp.search(query, 0, MAX_EMAILS_PER_RUN);
  let sentCount = 0;

  for (const thread of threads) {
    const messages = thread.getMessages();
    let allHandled = true;

    for (const msg of messages) {
      const subject = msg.getSubject() || "";
      const body = cleanBodyText_(msg);

      // Lewati email OTP dan email non-transaksi (promo/info limit/pengingat)
      if (OTP_REGEX.test(`${subject}\n${body}`)) {
        continue;
      }
      if (!TX_INTENT_REGEX.test(`${subject}\n${body}`)) {
        continue;
      }

      const emailId = accountPrefix ? `${accountPrefix}:${msg.getId()}` : msg.getId();
      const payload = {
        email_id: emailId,
        sender: msg.getFrom() || "",
        subject,
        body,
        received_at: msg.getDate().toISOString(),
      };

      const res = UrlFetchApp.fetch(`${baseUrl}/functions/v1/ingest`, {
        method: "post",
        contentType: "application/json",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: JSON.stringify(payload),
        muteHttpExceptions: true,
      });

      const code = res.getResponseCode();
      if (code === 200 || code === 201 || code === 202) {
        sentCount += 1;
      } else {
        allHandled = false;
        Logger.log(`Ingest gagal (${code}) untuk ${payload.email_id}: ${res.getContentText()}`);
      }
    }

    if (allHandled) {
      thread.addLabel(processedLabel);
    }
  }

  Logger.log(`Kasaku poll selesai. Email diproses: ${sentCount}`);
}

/**
 * Pasang Time-Driven Trigger: 1x sehari (mis. pukul 07:00 WIB)
 * untuk mencegah Supabase Free Tier di-pause setelah 7 hari inaktif.
 */
function keepAliveSupabase() {
  const { baseUrl, token } = getConfig_();
  const res = UrlFetchApp.fetch(`${baseUrl}/functions/v1/health`, {
    method: "get",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    muteHttpExceptions: true,
  });

  Logger.log(`Keep-alive status: ${res.getResponseCode()} — ${res.getContentText()}`);
}
