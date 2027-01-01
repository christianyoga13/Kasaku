// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: wallet;

/**
 * Kasaku iOS Widget (Scriptable) — Dynamic Photo Background
 * - Gambar 1 (bg-safe.jpg)  : Pengeluaran hari ini masih di bawah batas harian
 * - Gambar 2 (bg-limit.jpg) : Pengeluaran hari ini sudah mencapai / melewati batas harian
 * - Menyimpan URL & Token secara aman di iOS Keychain
 * - Gambar di-cache lokal di iPhone supaya loading instan & hemat kuota
 */

const KEY_URL = "kasaku_supabase_url";
const KEY_TOKEN = "kasaku_summary_token";

const BG_SAFE_URL =
  "https://raw.githubusercontent.com/christianyoga13/Kasaku/main/public/widget/bg-safe.jpg";
const BG_LIMIT_URL =
  "https://raw.githubusercontent.com/christianyoga13/Kasaku/main/public/widget/bg-limit.jpg";

// Kasaku Colors (tuned for high contrast over photo backgrounds)
const COLORS = {
  fallbackBg: Color.dynamic(new Color("#F8F9FB"), new Color("#111415")),
  glassCard: new Color("#0C0F10", 0.72),
  glassPill: new Color("#0C0F10", 0.58),
  primary: new Color("#B7C4FF"),
  text: new Color("#FFFFFF"),
  muted: new Color("#D4D7E2"),
  success: new Color("#86EFAC"),
  warning: new Color("#FCD34D"),
  error: new Color("#FF8A8A"),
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

async function loadCachedImage(cacheName, url) {
  try {
    const fm = FileManager.local();
    const dir = fm.joinPath(fm.cacheDirectory(), "kasaku-widget");
    if (!fm.fileExists(dir)) {
      fm.createDirectory(dir, true);
    }
    const filePath = fm.joinPath(dir, cacheName);
    if (fm.fileExists(filePath)) {
      return fm.readImage(filePath);
    }
    const req = new Request(url);
    req.timeoutInterval = 15;
    const img = await req.loadImage();
    fm.writeImage(filePath, img);
    return img;
  } catch {
    return null;
  }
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
  w.backgroundColor = COLORS.fallbackBg;
  w.setPadding(14, 14, 14, 14);
  const title = w.addText("Kasaku");
  title.font = Font.boldSystemFont(13);
  title.textColor = new Color("#0037B0");
  w.addSpacer(6);
  const txt = w.addText(message);
  txt.font = Font.systemFont(12);
  txt.textColor = Color.gray();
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

function buildSmallWidget(data, bgImg, atOrOverLimit) {
  const w = new ListWidget();
  w.backgroundColor = COLORS.fallbackBg;
  if (bgImg) {
    w.backgroundImage = bgImg;
  }
  w.setPadding(10, 10, 10, 10);

  // Top translucent pill header
  const topRow = w.addStack();
  topRow.centerAlignContent();

  const brandPill = topRow.addStack();
  brandPill.backgroundColor = COLORS.glassPill;
  brandPill.cornerRadius = 8;
  brandPill.setPadding(3, 7, 3, 7);
  const brand = brandPill.addText(atOrOverLimit ? "Kasaku · Limit!" : "Kasaku");
  brand.font = Font.boldSystemFont(10);
  brand.textColor = atOrOverLimit ? COLORS.error : COLORS.text;

  topRow.addSpacer();

  // Keep center open so the photo face stays clear
  w.addSpacer();

  // Bottom frosted dark card for clear readability
  const card = w.addStack();
  card.layoutVertically();
  card.backgroundColor = COLORS.glassCard;
  card.cornerRadius = 12;
  card.setPadding(8, 10, 8, 10);

  const lblToday = card.addText("Hari ini");
  lblToday.font = Font.mediumSystemFont(10);
  lblToday.textColor = COLORS.muted;

  const valToday = card.addText(formatRp(data.today_expense));
  valToday.font = Font.boldSystemFont(15);
  valToday.textColor = atOrOverLimit ? COLORS.error : COLORS.text;
  valToday.minimumScaleFactor = 0.7;
  valToday.lineLimit = 1;

  card.addSpacer(3);

  const hasBudget = data.monthly_budget_remaining !== null;
  const bottomVal = hasBudget
    ? data.monthly_budget_remaining
    : data.monthly_balance;
  const lblSub = card.addText(
    `${hasBudget ? "Sisa" : "Saldo"} ${formatRp(bottomVal, true)}`
  );
  lblSub.font = Font.semiboldSystemFont(11);
  lblSub.textColor =
    hasBudget && bottomVal < 0 ? COLORS.error : COLORS.success;
  lblSub.lineLimit = 1;

  return w;
}

function buildMediumWidget(data, bgImg, atOrOverLimit) {
  const w = new ListWidget();
  w.backgroundColor = COLORS.fallbackBg;
  if (bgImg) {
    w.backgroundImage = bgImg;
  }
  w.setPadding(10, 12, 10, 12);

  // Top Header Pills
  const header = w.addStack();
  header.centerAlignContent();

  const brandPill = header.addStack();
  brandPill.backgroundColor = COLORS.glassPill;
  brandPill.cornerRadius = 8;
  brandPill.setPadding(3, 8, 3, 8);
  const brand = brandPill.addText(
    atOrOverLimit ? "Kasaku · Batas harian tercapai" : "Kasaku"
  );
  brand.font = Font.boldSystemFont(11);
  brand.textColor = atOrOverLimit ? COLORS.error : COLORS.text;

  header.addSpacer();

  const timePill = header.addStack();
  timePill.backgroundColor = COLORS.glassPill;
  timePill.cornerRadius = 8;
  timePill.setPadding(3, 7, 3, 7);
  const updated = timePill.addText(`${formatWibTime(data.updated_at)} WIB`);
  updated.font = Font.mediumMonospacedSystemFont(10);
  updated.textColor = COLORS.muted;

  // Leave middle area open so the photo subject is clearly visible
  w.addSpacer();

  // Bottom 3-Column Frosted Glass Bar
  const row = w.addStack();
  row.spacing = 8;

  // Col 1: Pengeluaran hari ini
  const c1 = row.addStack();
  c1.layoutVertically();
  c1.backgroundColor = COLORS.glassCard;
  c1.cornerRadius = 11;
  c1.setPadding(7, 9, 7, 9);

  const c1Lbl = c1.addText("Hari ini");
  c1Lbl.font = Font.mediumSystemFont(10);
  c1Lbl.textColor = COLORS.muted;

  const c1Val = c1.addText(formatRp(data.today_expense, true));
  c1Val.font = Font.boldSystemFont(14);
  c1Val.textColor = atOrOverLimit ? COLORS.error : COLORS.text;
  c1Val.minimumScaleFactor = 0.7;
  c1Val.lineLimit = 1;

  const c1Sub = c1.addText(
    data.daily_limit !== null
      ? `Maks ${formatRp(data.daily_limit, true)}`
      : "Tanpa batas"
  );
  c1Sub.font = Font.systemFont(9);
  c1Sub.textColor = atOrOverLimit ? COLORS.error : COLORS.muted;

  // Col 2: Sisa budget / Saldo
  const c2 = row.addStack();
  c2.layoutVertically();
  c2.backgroundColor = COLORS.glassCard;
  c2.cornerRadius = 11;
  c2.setPadding(7, 9, 7, 9);

  const hasBudget = data.monthly_budget_remaining !== null;
  const c2Lbl = c2.addText(hasBudget ? "Sisa budget" : "Saldo");
  c2Lbl.font = Font.mediumSystemFont(10);
  c2Lbl.textColor = COLORS.muted;

  const c2Num = hasBudget ? data.monthly_budget_remaining : data.monthly_balance;
  const c2Val = c2.addText(formatRp(c2Num, true));
  c2Val.font = Font.boldSystemFont(14);
  c2Val.textColor = c2Num < 0 ? COLORS.error : COLORS.primary;
  c2Val.minimumScaleFactor = 0.7;
  c2Val.lineLimit = 1;

  const c2Sub = c2.addText(`Keluar ${formatRp(data.monthly_expense, true)}`);
  c2Sub.font = Font.systemFont(9);
  c2Sub.textColor = COLORS.muted;

  // Col 3: Pemasukan bulan ini
  const c3 = row.addStack();
  c3.layoutVertically();
  c3.backgroundColor = COLORS.glassCard;
  c3.cornerRadius = 11;
  c3.setPadding(7, 9, 7, 9);

  const c3Lbl = c3.addText("Pemasukan");
  c3Lbl.font = Font.mediumSystemFont(10);
  c3Lbl.textColor = COLORS.muted;

  const c3Val = c3.addText(formatRp(data.monthly_income, true));
  c3Val.font = Font.boldSystemFont(14);
  c3Val.textColor = COLORS.success;
  c3Val.minimumScaleFactor = 0.7;
  c3Val.lineLimit = 1;

  const c3Sub = c3.addText(data.period_month || "");
  c3Sub.font = Font.mediumMonospacedSystemFont(9);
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
    } else {
      const atOrOverLimit =
        data.daily_limit !== null && data.today_expense >= data.daily_limit;
      const bgImg = await loadCachedImage(
        atOrOverLimit ? "bg-limit.jpg" : "bg-safe.jpg",
        atOrOverLimit ? BG_LIMIT_URL : BG_SAFE_URL
      );

      if (config.widgetFamily === "small") {
        widget = buildSmallWidget(data, bgImg, atOrOverLimit);
      } else {
        widget = buildMediumWidget(data, bgImg, atOrOverLimit);
      }
    }
  } catch (err) {
    errorDetail =
      err && err.message ? err.message : "Gagal memuat ringkasan Kasaku.";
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
