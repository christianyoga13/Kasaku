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

  // 3. wondr by BNI QRIS expense (HTML format — strips city/postal cleanly)
  const wondrQris = parseBankEmail({
    email_id: "fixture-wondr-001",
    sender: "wondr@bni.co.id",
    subject: "Transaksi berhasil!",
    body: "<html><style>body{color:#000}</style><body><p>Hai, PENGGUNA CONTOH</p><p>Penerima WARKOP KAKAK JAKARTA SELATAN, 12930, ID Sumber dana PENGGUNA CONTOH TAPLUS MUDA Detail pembayaran Nominal Rp7.000 Total Rp7.000</p></body></html>",
    received_at: "2026-12-02T00:30:54Z",
  });
  assertEquals(wondrQris?.type, "expense", "wondr QRIS type");
  assertEquals(wondrQris?.amount, 7000, "wondr QRIS amount");
  assertEquals(wondrQris?.merchant, "WARKOP KAKAK", "wondr clean merchant");
  assertEquals(wondrQris?.bank_name, "BNI wondr", "wondr bank name");
  assertEquals(wondrQris?.confidence, "high", "wondr confidence");

  // 4. wondr by BNI self-transfer -> transfer
  const wondrSelfTransfer = parseBankEmail({
    email_id: "fixture-wondr-002",
    sender: "wondr@bni.co.id",
    subject: "Transfer berhasil!",
    body: "Transfer berhasil! Penerima PENGGUNA CONTOH - BCA • XXXX1234 Sumber dana PENGGUNA CONTOH TAPLUS MUDA Nominal Rp365.000 Biaya admin Rp2.500 Total Rp367.500",
    received_at: "2026-12-17T01:09:08Z",
  });
  assertEquals(wondrSelfTransfer?.type, "transfer", "wondr self-transfer type");
  assertEquals(wondrSelfTransfer?.amount, 367500, "wondr self-transfer total amount");

  // 5. Bank Jago QRIS payment (HTML format)
  const jagoPayment = parseBankEmail({
    email_id: "fixture-jago-001",
    sender: "Jago <noreply@jago.com>",
    subject: "You have made a payment to WARKOP CONTOH💸",
    body: "<html><style>.a{color:red}</style><body>Transaction Summary From 107000000000 To WARKOP CONTOH 9360000000000000000 Amount Rp 21.000 Transaction Date 06 December 2026, 21:17 WIB Transaction Status Successful</body></html>",
    received_at: "2026-12-06T14:17:34Z",
  });
  assertEquals(jagoPayment?.type, "expense", "Jago payment type");
  assertEquals(jagoPayment?.amount, 21000, "Jago payment amount");
  assertEquals(jagoPayment?.merchant, "WARKOP CONTOH", "Jago merchant");
  assertEquals(jagoPayment?.bank_name, "Bank Jago", "Jago bank name");

  // 6. Bank Jago non-transaction pocket notice -> null
  const jagoNotice = parseBankEmail({
    email_id: "fixture-jago-002",
    sender: "Jago <noreply@jago.com>",
    subject: "Study Card Pocket will be inactive in 3 days.",
    body: "Hello PENGGUNA CONTOH, Your Study Card Pocket will be inactive in 3 days.",
    received_at: "2026-12-12T00:00:12Z",
  });
  assertEquals(jagoNotice, null, "Jago non-transaction returns null");

  // 7. myBCA Virtual Account ("Internet Transaction Journal")
  const myBcaVa = parseBankEmail({
    email_id: "fixture-bca-va-001",
    sender: "BCA <bca@bca.co.id>",
    subject: "Internet Transaction Journal",
    body: "Hello PENGGUNA CONTOH, You just made a transaction through myBCA. Status : Successful Transaction Date : 31 Dec 2026 16:32:03 Transfer Type : Transfer to BCA Virtual Account Source of Fund : 7611xxxx53 BCA Virtual Account No. : 80777000000000000 Name : PLSTokopediaUser Company/Product Name : PT TOKOPEDIA / TOKOPEDIA Bill Total : IDR 202,500.00 Total Payment : IDR 202,500.00",
    received_at: "2026-12-31T09:32:03Z",
  });
  assertEquals(myBcaVa?.type, "expense", "myBCA VA type");
  assertEquals(myBcaVa?.amount, 202500, "myBCA VA amount");
  assertEquals(myBcaVa?.merchant, "PT TOKOPEDIA / TOKOPEDIA", "myBCA VA merchant");
  assertEquals(myBcaVa?.bank_name, "BCA", "myBCA VA bank name");

  // 7b. myBCA QRIS with "Merchant Location" MUST extract real Merchant Name, NEVER "Location"
  const myBcaQris = parseBankEmail({
    email_id: "fixture-bca-qris-001",
    sender: "BCA <bca@bca.co.id>",
    subject: "Internet Transaction Journal",
    body: "Status : Successful Payment to : KOPI KENANGAN Merchant Location : JAKARTA SELATAN Total Payment : IDR 17,000.00",
    received_at: "2026-12-28T06:58:00Z",
  });
  assertEquals(myBcaQris?.amount, 17000, "myBCA QRIS amount");
  assertEquals(myBcaQris?.merchant, "KOPI KENANGAN", "myBCA QRIS merchant (not Location)");

  // 8. Mandiri Livin' income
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

  // 9. Promo / limit info email with Rp300.000.000 MUST be ignored
  const bcaPromo = parseBankEmail({
    email_id: "fixture-bca-promo-001",
    sender: "bca@bca.co.id",
    subject: "Info Limit Transaksi Harian BCA",
    body: "Nikmati kemudahan limit transaksi hingga Rp300.000.000 per hari dengan promo spesial BCA.",
    received_at: "2027-01-01T02:00:00Z",
  });
  assertEquals(bcaPromo, null, "BCA promo/limit email ignored");

  // 10. Unpaid / waiting payment email MUST be ignored
  const unpaidEmail = parseBankEmail({
    email_id: "fixture-unpaid-001",
    sender: "noreply@tokopedia.com",
    subject: "Menunggu Pembayaran Untuk Mandiri E-Money",
    body: "Segera selesaikan pembayaran sebesar Rp100.000 sebelum batas waktu.",
    received_at: "2027-01-01T03:00:00Z",
  });
  assertEquals(unpaidEmail, null, "Waiting payment email ignored");

  console.log("All Kasaku bank email parser tests passed!");
}

runParserTests();
