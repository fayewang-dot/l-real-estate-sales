import type { EmailTemplate, Listing } from "@/types/listing";

export const DEFAULT_AD_FEE_TEMPLATE: EmailTemplate = {
  id: "advertising-fee-bilingual",
  name: "Advertising fee payment (EN + 中文) — L Real Estate",
  subjectEn: "Advertising fee payment — {{propertyAddress}}",
  bodyEn: `Dear {{vendor name}}

{{propertyAddress}}

Thank you for appointing me as your sales agent.

The advertising fee is {{amount}}. Please pay to the bank account below (also attached in the email):

L Real Estate Pty Ltd
BSB: 063 000
Account Number: 1439 2767
Amount: {{amount}}
Reference: {{apartmentNumber}} + Your Name

I am confident that we will achieve the best possible result once the property is listed, and work diligently to secure the strongest market price. Thank you again for your trust.

Kind regards,
Faye Wang
L Real Estate`,
  subjectZh: "{{propertyAddress}} 广告费付款通知",
  bodyZh: `尊敬的{{vendor name}}：

{{propertyAddress}}

感谢您选择我作为您的房产销售代理：

广告费用为{{amount}}，请您将款项支付至附在邮件中的银行账号，这里也单独列出账号给您：

L Real Estate Pty Ltd
BSB: 063 000
Account Number: 1439 2767
Amount: {{amount}}
Reference: {{apartmentNumber}} + YOUR NAME

我充满信心，将竭尽全力在上市后获得最佳出价，以确保您的房产能够以市场最佳价格成功售出。再次感谢您的信任。

最诚挚的问候，
王菲（Faye Wang）
L Real Estate`,
};

export interface DraftPlaceholders {
  propertyAddress: string;
  amount: string;
  vendorName: string;
  buyerName: string;
  apartmentNumber: string;
  depositAmount: string;
  purchasePrice: string;
  commission: string;
  commissionAmount: string;
  netTransferToVendor: string;
  depositTotal: string;
  inspectionOption1: string;
  inspectionOption2: string;
}

export function parseMoneyAmount(s: string): number {
  const m = s.match(/\$?\s*([\d,]+(?:\.\d{2})?)/);
  if (!m) return 0;
  return Number(m[1].replace(/,/g, ""));
}

export function parseDepositTotal(depositAmount: string): string {
  const totalMatch = depositAmount.match(
    /Total deposit\s*(\$[\d,]+(?:\.\d{2})?)/i
  );
  if (totalMatch) return totalMatch[1];
  const any = depositAmount.match(/\$[\d,]+(?:\.\d{2})?/);
  if (any) return any[0];
  return depositAmount.trim() || "[DEPOSIT TOTAL]";
}

export function parseCommissionPercent(commission: string): number {
  const m = commission.match(/([\d.]+)\s*%/);
  return m ? parseFloat(m[1]) : 0;
}

export function computeCommissionAmount(listing: Listing): string {
  const price = parseMoneyAmount(listing.purchasePrice);
  const pct = parseCommissionPercent(listing.commission);
  if (!price || !pct) {
    return listing.commission.trim() || "[COMMISSION AMOUNT]";
  }
  const amt = (price * pct) / 100;
  return `$${amt.toLocaleString("en-AU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function computeNetTransferToVendor(listing: Listing): string {
  const depositNum = parseMoneyAmount(parseDepositTotal(listing.depositAmount));
  const commissionNum = parseMoneyAmount(computeCommissionAmount(listing));
  if (!depositNum) return "[NET TRANSFER TO VENDOR]";
  const net = Math.max(0, depositNum - commissionNum);
  return `$${net.toLocaleString("en-AU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function parseAdvertisingAmount(fee: string): string {
  const match = fee.match(/\$[\d,]+(?:\.\d{2})?/);
  if (match) return match[0];
  if (fee.trim()) return fee.trim();
  return "$[Amount]";
}

export function placeholdersFromListing(listing: Listing): DraftPlaceholders {
  const address =
    listing.propertyAddress.trim() || "[Property Address]";
  const vendorName =
    listing.vendorName.trim() || "[Vendor name]";
  const buyerName =
    listing.buyerName.trim() || "[Buyer Name]";
  const apartmentNumber =
    listing.apartmentNumber.trim() || "[Apartment Number]";
  const depositAmount =
    listing.depositAmount.trim() || "[10% deposit amount]";
  const purchasePrice =
    listing.purchasePrice.trim() || "[PURCHASE PRICE]";
  const commission =
    listing.commission.trim() || "[COMMISSION (AS ON AUTHORITY)]";
  const commissionAmount = computeCommissionAmount(listing);
  const netTransferToVendor = computeNetTransferToVendor(listing);
  const depositTotal = parseDepositTotal(listing.depositAmount);
  return {
    propertyAddress: address,
    amount: parseAdvertisingAmount(listing.advertisingFee),
    vendorName,
    buyerName,
    apartmentNumber,
    depositAmount,
    purchasePrice,
    commission,
    commissionAmount,
    netTransferToVendor,
    depositTotal,
    inspectionOption1: "[Date] at [Time]",
    inspectionOption2: "[Date] at [Time]",
  };
}

export function applyPlaceholders(
  template: string,
  placeholders: DraftPlaceholders
): string {
  let out = template
    .replace(/\{\{propertyAddress\}\}/g, placeholders.propertyAddress)
    .replace(/\{\{amount\}\}/g, placeholders.amount)
    .replace(/\{\{vendor name\}\}/gi, placeholders.vendorName)
    .replace(/\{\{vendorName\}\}/g, placeholders.vendorName)
    .replace(/\{\{buyerName\}\}/g, placeholders.buyerName)
    .replace(/\{\{buyer name\}\}/gi, placeholders.buyerName)
    .replace(/\{\{purchaserName\}\}/g, placeholders.buyerName)
    .replace(/\{\{purchaser name\}\}/gi, placeholders.buyerName)
    .replace(/\{\{apartmentNumber\}\}/g, placeholders.apartmentNumber)
    .replace(/\{\{depositAmount\}\}/g, placeholders.depositAmount)
    .replace(/\{\{purchasePrice\}\}/g, placeholders.purchasePrice)
    .replace(/\{\{commission\}\}/g, placeholders.commission)
    .replace(/\{\{commissionAmount\}\}/g, placeholders.commissionAmount)
    .replace(/\{\{netTransferToVendor\}\}/g, placeholders.netTransferToVendor)
    .replace(/\{\{depositTotal\}\}/g, placeholders.depositTotal)
    .replace(/\{\{inspectionOption1\}\}/g, placeholders.inspectionOption1)
    .replace(/\{\{inspectionOption2\}\}/g, placeholders.inspectionOption2);

  out = out
    .replace(/\[Property Address\]/gi, placeholders.propertyAddress)
    .replace(/\[PROPERTY ADDRESS\]/g, placeholders.propertyAddress)
    .replace(/\[Buyer Name\]/g, placeholders.buyerName)
    .replace(/\[PURCHASER NAME\]/gi, placeholders.buyerName)
    .replace(/\[VENDOR NAME\]/gi, placeholders.vendorName)
    .replace(/\[Apartment Number\]/gi, placeholders.apartmentNumber)
    .replace(/APARTMENT NUMBER/g, placeholders.apartmentNumber)
    .replace(/\[ADVERTISING FEE\]/gi, placeholders.amount)
    .replace(/\[10% deposit amount\]/g, placeholders.depositAmount)
    .replace(/\[DEPOSIT TOTAL\]/g, placeholders.depositTotal)
    .replace(/\[PURCHASE PRICE\]/g, placeholders.purchasePrice)
    .replace(/\[COMMISSION \(AS ON AUTHORITY\)\]/g, placeholders.commission)
    .replace(/\[COMMISSION AMOUNT\]/g, placeholders.commissionAmount)
    .replace(/\[Your Name\]/g, placeholders.buyerName);

  return out;
}

export const DEFAULT_OFFER_INSTRUCTION_TEMPLATE: EmailTemplate = {
  id: "offer-instruction",
  name: "Offer instruction sent — L Real Estate",
  subjectEn: "Offer instructions — {{propertyAddress}}",
  bodyEn: `Dear {{buyerName}},

Thank you for considering making an offer on the property. Please see the property details below.

Property: {{propertyAddress}}

Here are the guidelines for making an offer:

Please fill out the details below and confirm with me via email. Once you complete the form below, I will prepare the offer contract for you:

1. Name (Please list the full names of everyone who will be on the contract):

Name: _______________________________

Mobile: _______________________________

Email: _______________________________

2. Permanent Living Address:

3. 10% Payment Date, when are you ready to pay the 10% deposit?

4. Subject to Finance? (usually 14 days):

Bank Name:____________________ How much will you borrow? (usually up to 80%)_________________

5. Settlement Date 30/45/60/90 days? ________________

6. Solicitor/Conveyancer Information

Company Name:____________________

Contact person's name:_________________

Email:____________________

Phone number:_________________

7. Please send your photo ID (driver's license or passport), if there are two people, we need everyone's photo ID and different emails.

(We can provide you with a receipt once we receive your deposit.)

8. What is your offer price?


Next steps:

9. Once you provide the above information, we will send you the sales contract to sign online.

10. Deposit: The owner only considers written offers and requires a $2,000 deposit. Once we receive your information, we will send you the transfer details:

If the owner accepts your offer, this $2,000 will become part of your 10% deposit.
If the owner refuses your offer, this $2,000 will be fully refunded.

Should you have any questions, please do not hesitate to contact me.

Kind Regards,

Faye Wang
Sales Consultant
L Real Estate`,
  subjectZh: "",
  bodyZh: "",
};

export const DEFAULT_OFFER_SIGNED_DEPOSIT_TEMPLATE: EmailTemplate = {
  id: "offer-signed-deposit",
  name: "Offer signed — $2,000 initial deposit",
  subjectEn: "Offer form and initial deposit for {{propertyAddress}}",
  bodyEn: `Hi {{buyerName}},

Thank you for your offer in regards to:

Address: {{propertyAddress}}

We have just sent you the offer form to sign. If you have not received it, please also check your junk/spam folder.

To proceed with your offer, please transfer an initial deposit of $2,000 to our Sales Trust account below.

Bank Details

Bank: CBA
Account Name: L REAL ESTATE PTY LTD SALES TRUST
BSB: 063 000
Account Number: 1439 2740

Reference: {{apartmentNumber}} + {{buyerName}}
Description: {{apartmentNumber}} + {{buyerName}}

Please send us a screenshot or payment confirmation once the transfer has been made.

If your offer is accepted and the contract is fully executed, the balance of the deposit will be payable in accordance with the contract of sale. For example, if the agreed deposit is 10% of the purchase price, the balance payable will be 10% less the $2,000 already paid.

For security, please verify the trust account details with us before transferring funds if you are unsure.

Should you have any questions, please do not hesitate to contact us.

Kind regards,
Faye Wang
L Real Estate`,
  subjectZh: "",
  bodyZh: "",
};

export const DEFAULT_DEPOSIT_PAYMENT_TEMPLATE: EmailTemplate = {
  id: "deposit-payment",
  name: "Deposit payment requested — balance of deposit",
  subjectEn: "Offer form and deposit payment for {{propertyAddress}}",
  bodyEn: `Hi {{buyerName}},

Thank you for your offer in regards to:

Address: {{propertyAddress}}

We have just sent you the offer form to sign. If you have not received it, please also check your junk/spam folder.

As per the offer/contract requirements, please arrange payment of the deposit being {{depositAmount}} to our Sales Trust account below.

Bank Details

Bank: CBA
Account Name: L REAL ESTATE PTY LTD SALES TRUST
BSB: 063 000
Account Number: 1439 2740

Reference: {{apartmentNumber}} + {{buyerName}}
Description: {{apartmentNumber}} + {{buyerName}}

Please send us a screenshot or payment confirmation once the transfer has been made.

For security, please verify the trust account details with us before transferring funds if you are unsure.

Should you have any questions, please do not hesitate to contact us.

Kind regards,
Faye Wang
L Real Estate`,
  subjectZh: "",
  bodyZh: "",
};

export const DEFAULT_ACCOUNTANT_DEPOSIT_RECEIPT_TEMPLATE: EmailTemplate = {
  id: "accountant-deposit-receipt",
  name: "Accountant — deposit receipt (Step 8)",
  subjectEn: "Deposit receipt request — {{propertyAddress}}",
  bodyEn: `Dear Accountant,

I hope you are well.

Please be advised that the purchaser has completed payment of the 10% deposit for the following property. Could you kindly prepare and issue the deposit receipt accordingly?

Property: {{propertyAddress}}

Purchaser(s): {{buyerName}}

Deposit Amount: AUD {{depositTotal}}

Please forward the receipt to me once issued for our records and purchaser correspondence.

Should you require any additional information, please let me know.

Many thanks.

Kind regards,
Faye Wang
L Real Estate`,
  subjectZh: "",
  bodyZh: "",
};

export const EMAIL_PLACEHOLDER_HINT = `{{propertyAddress}}, {{vendorName}}, {{vendor name}}, {{buyerName}}, {{buyer name}}, {{purchaserName}}, {{apartmentNumber}}, {{amount}}, {{depositAmount}}, {{depositTotal}}, {{purchasePrice}}, {{commission}}, {{commissionAmount}}, {{netTransferToVendor}}, {{inspectionOption1}}, {{inspectionOption2}}`;

export const DEFAULT_SOLD_UPDATE_TEMPLATE: EmailTemplate = {
  id: "sold-update-welcome-pack",
  name: "Sold update — Welcome Pack",
  subjectEn: "Welcome to your new home — {{propertyAddress}}",
  bodyEn: `Dear {{buyerName}},

{{propertyAddress}}

Congratulations on your new home! We are thrilled to welcome you to this exciting chapter of your life.

Please find the Welcome Pack attached, which includes all the essential information to help you settle in smoothly. Below are some key details for your reference:

Gas, Electricity, Water, Internet etc

To ensure a smooth transition into your new home, it is imperative that you arrange for the utilities (such as gas, electricity, water, and internet) to be connected in your name. We highly recommend using MyConnect, a completely free service that will handle all of your connections in one call. Simply provide them with your photo ID to connect your cold water. They should call you, if not please call them.

Submit Connection Online:
https://www.myconnect.com.au/landing/l-real-estate/

MyConnect's contact details are as follows:

Phone: 1300 854 478
Email: enquiry@myconnect.com.au
Website: myconnect.com.au

If you choose not to use MyConnect, please be sure to provide our office with confirmation of your utility connections prior to your move.

If you have any further questions, please contact the building manager (contact details are provided in the attachment) for information regarding utilities connections. If the building manager is unable to assist you, please inform us immediately. Please refer to the attached utilities information for the building for your reference.

Book Life for moving

To ensure a smooth moving process, it is crucial that you send your information to the Building Manager to book the lift in advance. Please refer to the attachment for the Building Manager's contact information. If you have any further inquiries, please do not hesitate to contact the Building Manager directly. In the event that they are unable to assist you with any building-related information, please inform us immediately.

Key Collection

To collect your keys, please ensure that you and the agent receive the settlement email. Please bring a valid photo ID when collecting the keys from our office between 10am and 5pm, Monday to Friday just after property settled.

Our Office Address: opposite 220 Spencer St, Melbourne VIC 3000, next to the Subway restaurant. Please note that our office is closed on Sundays.

Our office map:
https://lrealestate.com.au/contact-us/

Should you have any questions, please reply to this email, and we will endeavor to respond within 24 hours.

Kind regards,
Faye Wang
L Real Estate`,
  subjectZh: "欢迎入住新家 — {{propertyAddress}}",
  bodyZh: `尊敬的 {{buyerName}}：

{{propertyAddress}}

恭喜您购入新居！我们很高兴与您一同开启这段崭新的生活篇章。

随信附上 Welcome Pack（欢迎资料包），其中包含帮助您顺利入住的重要信息。以下为部分关键事项供您参考：

燃气、电力、自来水、网络等

为确保顺利入住，请务必以您的名义办理燃气、电力、自来水及网络等公用事业开通。我们强烈推荐使用 MyConnect 免费一站式服务，只需提供 photo ID 即可办理冷水开通。他们应会主动联系您；如未收到来电，请直接致电 MyConnect。

在线提交开通申请：
https://www.myconnect.com.au/landing/l-real-estate/

MyConnect 联系方式：
电话：1300 854 478
邮箱：enquiry@myconnect.com.au
网站：myconnect.com.au

如不使用 MyConnect，请在搬入前向本办公室提供公用事业开通确认。

如有疑问，请联系大楼管理员（联系方式见附件）。如管理员无法协助，请立即告知我们。请参阅附件中的大楼公用事业说明。

搬家公司预约（Book Life for moving）

为确保搬入顺利，请务必提前将您的信息发送给大楼管理员以预约货梯。管理员联系方式见附件。如有疑问请直接联系管理员；如无法获得大楼相关信息，请立即告知我们。

领取钥匙

领取钥匙前，请确保您与代理均已收到交割（settlement）确认邮件。交割完成后，请于周一至周五 10:00–17:00 携带有效 photo ID 至本办公室领取钥匙。

办公室地址：220 Spencer St 对面，Melbourne VIC 3000，Subway 餐厅旁。周日休息。

办公室地图：
https://lrealestate.com.au/contact-us/

如有任何问题，请回复本邮件，我们将在 24 小时内回复。

此致
王菲（Faye Wang）
L Real Estate`,
};

export const DEFAULT_PRE_SETTLEMENT_TEMPLATE: EmailTemplate = {
  id: "pre-settlement-inspection",
  name: "Pre-settlement inspection",
  subjectEn: "Pre-Settlement Inspection - {{propertyAddress}}",
  bodyEn: `Hi {{buyerName}},

I hope you are well.

As settlement for {{propertyAddress}} is approaching, we would like to arrange your pre-settlement inspection.

Please let me know which of the following times would suit you:

Option 1: {{inspectionOption1}}
Option 2: {{inspectionOption2}}

The purpose of the inspection is to allow you to check the property prior to settlement and confirm it is in the expected condition.

Once you confirm your preferred time, I will arrange access and send you a confirmation.

Kind regards,
Faye Wang
L Real Estate`,
  subjectZh: "{{propertyAddress}} 交割前验房预约",
  bodyZh: `Hi {{buyerName}}，

您好。

由于 {{propertyAddress}} 即将交割，我们想为您安排交割前验房。

请您看看以下时间哪个方便：

选项 1：{{inspectionOption1}}
选项 2：{{inspectionOption2}}

此次验房主要是让您在交割前检查物业，并确认物业状态符合预期。

您确认时间后，我会安排进入物业并发确认信息给您。

谢谢，
Faye Wang
L Real Estate`,
};

export const DEFAULT_VENDOR_BANK_TEMPLATE: EmailTemplate = {
  id: "vendor-bank-details",
  name: "Vendor bank details — deposit release",
  subjectEn: "Bank details for deposit transfer — {{propertyAddress}}",
  bodyEn: `Dear {{vendorName}}

{{propertyAddress}}

We would like to express our heartfelt thanks for giving us the opportunity to sell your property. It has been a pleasure working with you. We are ready to transfer the balance of the deposit to you after the property settled.

Please kindly provide us with your preferred bank account details for a prompt transfer.

Please provide:
Bank Account Name:
Bank Name:
BSB Number:
Account Number:

Settlement Breakdown

Advertisement Fee paid by the vendor already

Deposit Paid to Us (10%): {{depositTotal}}

Less: Commission: {{commission}} × {{purchasePrice}} = {{commissionAmount}}

Net Transfer to Vendor: {{netTransferToVendor}}

Thank you once again for choosing us as your real estate partner. Should you have any questions or require further assistance, please don't hesitate to reach out.

Kind regards,
Faye Wang
L Real Estate`,
  subjectZh: "请提供银行账户信息 — {{propertyAddress}}",
  bodyZh: `尊敬的 {{vendorName}}：

{{propertyAddress}}

非常感谢您选择我们出售您的物业，能与您合作是我们的荣幸。物业交割后，我们将把定金余额转给您。

请提供您希望收款使用的银行账户信息，以便我们尽快安排转账。

请填写：
账户名称（Bank Account Name）：
银行名称（Bank Name）：
BSB：
账号（Account Number）：

结算明细

广告费（已由业主支付）

已付定金（10%）：{{depositTotal}}

扣除佣金：{{commission}} × {{purchasePrice}} = {{commissionAmount}}

最终转入业主账户金额：{{netTransferToVendor}}

再次感谢您选择 L Real Estate。如有任何问题，请随时与我们联系。

此致
王菲（Faye Wang）
L Real Estate`,
};

export const DEFAULT_ACCOUNTANT_DEPOSIT_TEMPLATE: EmailTemplate = {
  id: "accountant-deposit-release",
  name: "Accountant deposit release",
  subjectEn: "Deposit release — {{propertyAddress}}",
  bodyEn: `Hi Accountant,

{{propertyAddress}} has settled.

Please process the transfer according to the details below.

Settlement breakdown:
Advertisement fee (paid by vendor already)

Deposit received from purchaser (10%): {{depositTotal}}

Less commission ({{commission}} + GST): - {{commissionAmount}}

Net amount to vendor: {{netTransferToVendor}}

Vendor bank details (to be confirmed):
Account name:
BSB:
Account number:

Kind regards,
Faye Wang
L Real Estate`,
  subjectZh: "定金释放 — {{propertyAddress}}",
  bodyZh: `Hi Accountant,

{{propertyAddress}} 已交割

请按照如下信息进行打款。

结算明细：广告费（由业主已支付）

买家已支付定金（10%）：{{depositTotal}}

扣除佣金（{{commission}} + GST）：- {{commissionAmount}}

最终转入业主账户金额：{{netTransferToVendor}}

转款银行账户信息如下：

账户名称：
BSB：
账号：

王菲（Faye Wang）
L Real Estate`,
};

export function buildEmailDraft(
  template: EmailTemplate,
  placeholders: DraftPlaceholders
): {
  subject: string;
  bodyPlain: string;
  preview: string;
} {
  const subject = applyPlaceholders(template.subjectEn, placeholders);
  const bodyEn = applyPlaceholders(template.bodyEn, placeholders);

  if (template.bodyZh.trim()) {
    const bodyZh = applyPlaceholders(template.bodyZh, placeholders);
    const bodyPlain = `${bodyEn}\n\n---\n\n${bodyZh}`;
    return {
      subject,
      bodyPlain,
      preview: `Subject: ${subject}\n\n${bodyPlain}`,
    };
  }

  return {
    subject,
    bodyPlain: bodyEn,
    preview: `Subject: ${subject}\n\n${bodyEn}`,
  };
}

/** @deprecated use buildEmailDraft */
export function buildBilingualDraft(
  template: EmailTemplate,
  placeholders: DraftPlaceholders
) {
  return buildEmailDraft(template, placeholders);
}
