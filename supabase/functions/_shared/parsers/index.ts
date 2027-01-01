import { bcaParser } from "./bca.ts";
import { genericIndonesianBankParser } from "./generic.ts";
import { jagoParser } from "./jago.ts";
import { mandiriParser } from "./mandiri.ts";
import { isNonTransactionEmail } from "./types.ts";
import { wondrBniParser } from "./wondr-bni.ts";
import type {
  BankEmailParser,
  ParsedTransaction,
  RawEmailPayload,
} from "./types.ts";

export const PARSER_REGISTRY: BankEmailParser[] = [
  wondrBniParser,
  jagoParser,
  bcaParser,
  mandiriParser,
  genericIndonesianBankParser,
];

export function parseBankEmail(
  email: RawEmailPayload
): ParsedTransaction | null {
  if (isNonTransactionEmail(email.subject, email.body)) {
    return null;
  }

  for (const parser of PARSER_REGISTRY) {
    if (!parser.canParse(email)) continue;
    try {
      const result = parser.parse(email);
      if (result) return result;
    } catch {
      // Fail-safe: continue to next parser or fall through to failed_emails
    }
  }
  return null;
}

export {
  hasTransactionIntent,
  isNonTransactionEmail,
  isOtpEmail,
  parseRupiahInteger,
  stripHtml,
} from "./types.ts";
export type { BankEmailParser, ParsedTransaction, RawEmailPayload } from "./types.ts";
