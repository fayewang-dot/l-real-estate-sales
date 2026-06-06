import { parseAuthorityLines } from "../src/lib/pdf-extract.ts";
import {
  RTA_SAMPLE_LINES,
  RTA_INLINE_SAMPLE_LINES,
} from "../src/lib/pdf-extract.fixtures.ts";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const a = parseAuthorityLines(RTA_SAMPLE_LINES);
assert(a.propertyAddress.includes("Richmond"), "address");
assert(a.vendorName === "Jane Elizabeth Smith", "vendor name");
assert(a.vendorEmail === "jane.smith@example.com", "email");
assert(a.vendorPhone.includes("0412"), "phone");
assert(a.advertisingFee.includes("2,500") && a.advertisingFee.includes("GST"), "ad fee");
assert(a.commission === "2.20% including GST", "commission");

const b = parseAuthorityLines(RTA_INLINE_SAMPLE_LINES);
assert(b.propertyAddress.includes("Melbourne"), "inline address");
assert(b.vendorName === "John Wu", "inline name");
assert(b.commission === "1.5% + GST", "inline commission");

console.log("pdf-extract fixtures: OK");
