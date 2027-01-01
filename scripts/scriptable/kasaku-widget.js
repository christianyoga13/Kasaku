// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: wallet;

/**
 * Kasaku iOS Widget (Scriptable)
 * - Mendukung Home Screen (Small & Medium) dan Lock Screen (Rectangular)
 * - Menyimpan URL & Token secara aman di iOS Keychain (tidak di-hardcode)
 * - Palet warna Editorial Slate & Cobalt (Light & Dark mode otomatis)
 */

const KEY_URL = "kasaku_supabase_url";
const KEY_TOKEN = "kasaku_summary_token";

// Kasaku Semantic Colors (DESIGN.md)
const COLORS = {
  bg: Color.dynamic(new Color("#F8F9FB"), new Color("#111415")),
  card: Color.dynamic(new Color("#FFFFFF"), new Color("#191C1E")),
  primary: Color.dynamic(new Color("#0037B0"), new Color("#B7C4FF")),
  text: Color.dynamic(new Color("#191C1E"), new Color("#E1E2E4")),
  muted: Color.dynamic(new Color("#434655"), new Color("#C4C5D7")),
  success: Color.dynamic(new Color("#15803D"), new Color("#86EFAC")),
  warning: Color.dynamic(new Color("#B45309"), new Color("#FCD34D")),
  error: Color.dynamic(new Color("#BA1A1A"), new Color("#FFB4AB")),
};

function formatRp(amount, compact = false) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return "-";
  }
  const num = Math.trunc(Number(amount));
  const sign = num < 0 ? "-" : "";
  const abs = Math.abs(num);

  if (compact && abs >= 1_000_000) {
    const jt = (abs / 1_000_000).toFixed(1).replace(/\.0$/, "").replace(".", ",");
    return `${sign}Rp${jt}jt`;
  }
  if (compact && abs >= 100_000) {
    const rb = Math.round(abs / 1_000);
    return `${sign}Rp${rb}rb`;
  }

  const formatted = String(abs).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}Rp${formatted}`;
}

function formatWibTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  const hh = String(wib.getUTCHours()).padStart(2, "0");
  const mm = String(wib.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function normalizeBaseUrl(rawUrl) {
  let clean = String(rawUrl || "").trim();
  if (!clean) return "";
  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean}`;
  }
  clean = clean.replace(/\/functions\/v1\/.*$/i, "").replace(/\/+$/, "");
  return clean;
}

async function promptCredentials(defaultUrl = "") {
  const alert = new Alert();
  alert.title = "Setup Widget Kasaku";
  alert.message =
    "Masukkan Supabase Project URL (contoh: https://amcuxaohgcmdqboxicfu.supabase.co) dan Token API (scope: summary).";
  alert.addTextField("https://xxxx.supabase.co", defaultUrl);
  alert.addSecureTextField("Token summary (ksk_...)", "");
  alert.addAction("Simpan ke Keychain");
  alert.addCancelAction("Batal");

  const idx = await alert.presentAlert();
  if (idx !== 0) return null;

  const url = normalizeBaseUrl(alert.textFieldValue(0));
  const token = alert.textFieldValue(1).trim();
  if (!url || !token) return null;

  Keychain.set(KEY_URL, url);
  Keychain.set(KEY_TOKEN, token);
  return { url, token };
}

async function ensureCredentials() {
  if (Keychain.contains(KEY_URL) && Keychain.contains(KEY_TOKEN)) {
    return {
      url: normalizeBaseUrl(Keychain.get(KEY_URL)),
      token: Keychain.get(KEY_TOKEN).trim(),
    };
  }

  if (config.runsInWidget) {
    return null;
  }

  return await promptCredentials();
}

async function fetchSummary(creds) {
  const req = new Request(`${creds.url}/functions/v1/summary`);
  req.method = "GET";
  req.headers = {
    Authorization: `Bearer ${creds.token}`,
    Accept: "application/json",
  };
  req.timeoutInterval = 15;
  const text = await req.loadString();
  const status = req.response ? req.response.statusCode : 0;
  try {
    const json = JSON.parse(text);
    if (status >= 400 && !json.error) {
      return { error: `HTTP ${status}` };
    }
    return json;
  } catch {
    throw new Error(`HTTP ${status}: respon bukan JSON (${creds.url})`);
  }
}

function buildErrorWidget(message) {
  const w = new ListWidget();
  w.backgroundColor = COLORS.bg;
  w.setPadding(14, 14, 14, 14);
  const title = w.addText("Kasaku");
  title.font = Font.boldSystemFont(13);
  title.textColor = COLORS.primary;
  w.addSpacer(6);
  const txt = w.addText(message);
  txt.font = Font.systemFont(12);
  txt.textColor = COLORS.muted;
  return w;
}

function buildLockScreenWidget(data) {
  const w = new ListWidget();
  const title = w.addText("Kasaku");
  title.font = Font.boldSystemFont(12);

  const l1 = w.addText(`Hari ini: ${formatRp(data.today_expense, true)}`);
  l1.font = Font.semiboldSystemFont(13);

  const remain =
    data.monthly_budget_remaining !== null
      ? `Sisa: ${formatRp(data.monthly_budget_remaining, true)}`
      : `Saldo: ${formatRp(data.monthly_balance, true)}`;
  const l2 = w.addText(remain);
  l2.font = Font.systemFont(12);
  return w;
}

function buildSmallWidget(data) {
  const w = new ListWidget();
  w.backgroundColor = COLORS.bg;
  w.setPadding(14, 14, 14, 14);

  const header = w.addStack();
  header.centerAlignContent();
  const brand = header.addText("Kasaku");
  brand.font = Font.boldSystemFont(12);
  brand.textColor = COLORS.primary;
  header.addSpacer();
  const updated = header.addText(formatWibTime(data.updated_at));
  updated.font = Font.mediumMonospacedSystemFont(10);
  updated.textColor = COLORS.muted;

  w.addSpacer(8);

  const lblToday = w.addText("Hari ini");
  lblToday.font = Font.mediumSystemFont(11);
  lblToday.textColor = COLORS.muted;

  const overDaily =
    data.daily_limit !== null && data.today_expense > data.daily_limit;
  const valToday = w.addText(formatRp(data.today_expense));
  valToday.font = Font.boldSystemFont(18);
  valToday.textColor = overDaily ? COLORS.error : COLORS.text;
  valToday.minimumScaleFactor = 0.7;
  valToday.lineLimit = 1;

  w.addSpacer(10);

  const hasBudget = data.monthly_budget_remaining !== null;
  const lblBottom = w.addText(hasBudget ? "Sisa budget" : "Pemasukan");
  lblBottom.font = Font.mediumSystemFont(11);
  lblBottom.textColor = COLORS.muted;

  const bottomVal = hasBudget
    ? data.monthly_budget_remaining
    : data.monthly_income;
  const valBottom = w.addText(formatRp(bottomVal));
  valBottom.font = Font.semiboldSystemFont(14);
  valBottom.textColor =
    hasBudget && bottomVal < 0 ? COLORS.error : COLORS.success;
  valBottom.minimumScaleFactor = 0.75;
  valBottom.lineLimit = 1;

  return w;
}

function buildMediumWidget(data) {
  const w = new ListWidget();
  w.backgroundColor = COLORS.bg;
  w.setPadding(14, 16, 14, 16);

  // Top Header
  const header = w.addStack();
  header.centerAlignContent();
  const brand = header.addText("Kasaku");
  brand.font = Font.boldSystemFont(13);
  brand.textColor = COLORS.primary;
  header.addSpacer();

  if (data.needs_review_count > 0) {
    const badge = header.addText(`Perlu dicek: ${data.needs_review_count}  ·  `);
    badge.font = Font.semiboldSystemFont(11);
    badge.textColor = COLORS.warning;
  }

  const updated = header.addText(`${formatWibTime(data.updated_at)} WIB`);
  updated.font = Font.mediumMonospacedSystemFont(10);
  updated.textColor = COLORS.muted;

  w.addSpacer(10);

  // Main 3-Column Metrics Row
  const row = w.addStack();
  row.spacing = 10;

  // Col 1: Pengeluaran hari ini
  const c1 = row.addStack();
  c1.layoutVertically();
  c1.backgroundColor = COLORS.card;
  c1.cornerRadius = 12;
  c1.setPadding(10, 10, 10, 10);

  const c1Lbl = c1.addText("Hari ini");
  c1Lbl.font = Font.mediumSystemFont(11);
  c1Lbl.textColor = COLORS.muted;
  c1.addSpacer(4);

  const overDaily =
    data.daily_limit !== null && data.today_expense > data.daily_limit;
  const c1Val = c1.addText(formatRp(data.today_expense, true));
  c1Val.font = Font.boldSystemFont(16);
  c1Val.textColor = overDaily ? COLORS.error : COLORS.text;
  c1Val.minimumScaleFactor = 0.7;
  c1Val.lineLimit = 1;

  c1.addSpacer(2);
  const c1Sub = c1.addText(
    data.daily_limit !== null
      ? `Batas ${formatRp(data.daily_limit, true)}`
      : "Tanpa batas"
  );
  c1Sub.font = Font.systemFont(10);
  c1Sub.textColor = overDaily ? COLORS.error : COLORS.muted;

  // Col 2: Sisa budget bulan ini
  const c2 = row.addStack();
  c2.layoutVertically();
  c2.backgroundColor = COLORS.card;
  c2.cornerRadius = 12;
  c2.setPadding(10, 10, 10, 10);

  const hasBudget = data.monthly_budget_remaining !== null;
  const c2Lbl = c2.addText(hasBudget ? "Sisa budget" : "Saldo bulan");
  c2Lbl.font = Font.mediumSystemFont(11);
  c2Lbl.textColor = COLORS.muted;
  c2.addSpacer(4);

  const c2Num = hasBudget ? data.monthly_budget_remaining : data.monthly_balance;
  const c2Val = c2.addText(formatRp(c2Num, true));
  c2Val.font = Font.boldSystemFont(16);
  c2Val.textColor = c2Num < 0 ? COLORS.error : COLORS.primary;
  c2Val.minimumScaleFactor = 0.7;
  c2Val.lineLimit = 1;

  c2.addSpacer(2);
  const c2Sub = c2.addText(`Keluar ${formatRp(data.monthly_expense, true)}`);
  c2Sub.font = Font.systemFont(10);
  c2Sub.textColor = COLORS.muted;

  // Col 3: Pemasukan bulan ini
  const c3 = row.addStack();
  c3.layoutVertically();
  c3.backgroundColor = COLORS.card;
  c3.cornerRadius = 12;
  c3.setPadding(10, 10, 10, 10);

  const c3Lbl = c3.addText("Pemasukan");
  c3Lbl.font = Font.mediumSystemFont(11);
  c3Lbl.textColor = COLORS.muted;
  c3.addSpacer(4);

  const c3Val = c3.addText(formatRp(data.monthly_income, true));
  c3Val.font = Font.boldSystemFont(16);
  c3Val.textColor = COLORS.success;
  c3Val.minimumScaleFactor = 0.7;
  c3Val.lineLimit = 1;

  c3.addSpacer(2);
  const c3Sub = c3.addText(data.period_month || "");
  c3Sub.font = Font.mediumMonospacedSystemFont(10);
  c3Sub.textColor = COLORS.muted;

  return w;
}

async function main() {
  const creds = await ensureCredentials();
  if (!creds) {
    const errW = buildErrorWidget("Buka script di Scriptable untuk isi token.");
    if (config.runsInWidget) Script.setWidget(errW);
    else await errW.presentMedium();
    return;
  }

  let widget;
  let errorDetail = null;
  try {
    const data = await fetchSummary(creds);
    if (data.error) {
      errorDetail = `Gagal (${data.error})`;
      widget = buildErrorWidget(errorDetail);
    } else if (config.widgetFamily === "accessoryRectangular") {
      widget = buildLockScreenWidget(data);
    } else if (config.widgetFamily === "small") {
      widget = buildSmallWidget(data);
    } else {
      widget = buildMediumWidget(data);
    }
  } catch (err) {
    errorDetail = err && err.message ? err.message : "Gagal memuat ringkasan Kasaku.";
    widget = buildErrorWidget(errorDetail);
  }

  if (config.runsInWidget) {
    Script.setWidget(widget);
  } else {
    if (errorDetail) {
      const a = new Alert();
      a.title = "Widget Kasaku Error";
      a.message = `${errorDetail}\n\nURL saat ini: ${creds.url}`;
      a.addAction("Ubah URL & Token");
      a.addCancelAction("Tutup");
      if ((await a.presentAlert()) === 0) {
        const updated = await promptCredentials(creds.url);
        if (updated) {
          await main();
          return;
        }
      }
    }
    await widget.presentMedium();
  }
}

await main();
Script.complete();
