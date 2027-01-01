import { isOtpEmail, parseBankEmail, parseRupiahInteger } from "./index.ts";

function assertEquals<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function runParserTests() {
  // 1. Rupiah integer parsing
  assertEquals(parseRupiahInteger("Rp 150.000,00"), 150000, "Rp with comma cents");
  assertEquals(parseRupiahInteger("Rp45.000"), 45000, "Compact Rp");
  assertEquals(parseRupiahInteger("IDR 1,250,000.00"), 1250000, "IDR with dot cents");
  assertEquals(parseRupiahInteger("Tanpa nominal"), null, "Missing amount");

  // 2. OTP detection
  assertEquals(
    isOtpEmail("Kode OTP Transaksi", "Jangan berikan kode OTP 123456 kepada siapa pun."),
    true,
    "OTP detected"
  );
  assertEquals(
    isOtpEmail("Notifikasi Transaksi QRIS", "Pembayaran Rp45.000 di KOPI KENANGAN berhasil."),
    false,
    "Normal transaction not OTP"
  );

  // 3. BCA QRIS expense
  const bcaExpense = parseBankEmail({
    email_id: "fixture-bca-001",
    sender: "bca@bca.co.id",
    subject: "Notifikasi Transaksi QRIS BCA",
    body: "Transaksi QRIS berhasil sebesar Rp 45.000,00 di KOPI KENANGAN pada 01/01/2027 14:20 WIB.",
    received_at: "2027-01-01T07:20:00Z",
  });
  assertEquals(bcaExpense?.type, "expense", "BCA expense type");
  assertEquals(bcaExpense?.amount, 45000, "BCA expense amount");
  assertEquals(bcaExpense?.bank_name, "BCA", "BCA bank name");

  // 4. BCA Top-up e-wallet -> transfer
  const bcaTransfer = parseBankEmail({
    email_id: "fixture-bca-002",
    sender: "bca@bca.co.id",
    subject: "Bukti Transfer BCA",
    body: "Top Up GoPay sebesar Rp200.000 berhasil diproses.",
    received_at: "2027-01-01T02:40:00Z",
  });
  assertEquals(bcaTransfer?.type, "transfer", "BCA topup detected as transfer");
  assertEquals(bcaTransfer?.amount, 200000, "BCA topup amount");

  // 5. Mandiri Livin' income
  const mandiriIncome = parseBankEmail({
    email_id: "fixture-mandiri-001",
    sender: "noreply@bankmandiri.co.id",
    subject: "Notifikasi Transfer Masuk Livin' by Mandiri",
    body: "Dana masuk sebesar IDR 500,000.00 dari PT CONTOH MAJU.",
    received_at: "2027-01-01T01:00:00Z",
  });
  assertEquals(mandiriIncome?.type, "income", "Mandiri income type");
  assertEquals(mandiriIncome?.amount, 500000, "Mandiri income amount");
  assertEquals(mandiriIncome?.bank_name, "Mandiri", "Mandiri bank name");

  // 6. Unparseable email -> null (goes to failed_emails)
  const failed = parseBankEmail({
    email_id: "fixture-unknown-001",
    sender: "info@bank.co.id",
    subject: "Pembaruan Syarat dan Ketentuan",
    body: "Halo nasabah, terdapat pembaruan kebijakan layanan kami.",
    received_at: "2027-01-01T00:00:00Z",
  });
  assertEquals(failed, null, "Non-transaction email returns null");

  console.log("All Kasaku bank email parser tests passed!");
}

runParserTests();
