import { jsPDF } from 'jspdf';

import type { BusinessProfile, Customer, Project } from '@/data';
import { formatLongDate, formatNaira, todayISO } from '@/lib/date';
import { formatPhoneDisplay } from '@/lib/phone';

export interface PaymentReceiptInput {
  business?: BusinessProfile | null;
  customer?: Pick<Customer, 'id' | 'fullName' | 'phoneE164' | 'whatsappE164'> | null;
  customerName: string;
  customerPhone?: string;
  project: Pick<Project, 'id' | 'name' | 'quantity' | 'amountCharged' | 'expectedDeliveryAt'>;
  paymentAmount: number;
  paymentDate: string;
  paymentNotes?: string;
  /** 1-based sequence number of this payment on the job (1 = first deposit/full, 2+ = subsequent installment). */
  paymentIndex: number;
  /** Cumulative amount paid on this job including this payment. */
  totalPaidAfterThis: number;
  /** Optional FinanceEntry id or batch ref used to derive a deterministic receipt code. */
  receiptId?: string;
}

export interface PaymentReceiptData {
  receiptNumber: string;
  studioName: string;
  studioPhone: string;
  studioAddress: string;
  customerName: string;
  customerWhatsapp: string;
  projectName: string;
  quantity: number;
  paymentAmount: number;
  paymentDate: string;
  paymentNotes?: string;
  paymentIndex: number;
  paymentTypeLabel: string;
  isFullSettlement: boolean;
  totalCharged: number;
  totalPaidAfterThis: number;
  remainingBalance: number;
  expectedDeliveryAt?: string;
}

function buildReceiptNumber(dateISO: string, paymentIndex: number, receiptId?: string): string {
  const datePart = dateISO.replace(/-/g, '').slice(2, 8) || todayISO().replace(/-/g, '').slice(2, 8);
  const rawSuffix = receiptId
    ? receiptId.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase()
    : `${String(paymentIndex).padStart(2, '0')}`;
  return `RCP-${datePart}-${rawSuffix}`;
}

export function buildPaymentReceipt(input: PaymentReceiptInput): PaymentReceiptData {
  const totalCharged = Math.max(0, input.project.amountCharged ?? 0);
  const totalPaidAfterThis = Math.max(0, input.totalPaidAfterThis);
  const remainingBalance = totalCharged > 0 ? Math.max(0, totalCharged - totalPaidAfterThis) : 0;
  const isFullSettlement = totalCharged > 0 && remainingBalance === 0;

  let paymentTypeLabel: string;
  if (isFullSettlement) {
    paymentTypeLabel =
      input.paymentIndex <= 1 && totalPaidAfterThis <= input.paymentAmount
        ? 'Full Payment (Paid in Full)'
        : 'Final Balance Payment (Paid in Full)';
  } else if (input.paymentIndex <= 1) {
    paymentTypeLabel = 'Advance / Deposit Payment';
  } else {
    paymentTypeLabel = `Advance / Part Payment #${input.paymentIndex}`;
  }

  const studioPhoneRaw = input.business?.whatsappNumber || input.business?.phoneNumber || '';
  const customerWhatsapp =
    input.customer?.whatsappE164 || input.customer?.phoneE164 || input.customerPhone || '';

  return {
    receiptNumber: buildReceiptNumber(input.paymentDate, input.paymentIndex, input.receiptId),
    studioName: input.business?.businessName?.trim() || 'DIOKS Fashion Studio',
    studioPhone: studioPhoneRaw ? formatPhoneDisplay(studioPhoneRaw) : '',
    studioAddress: input.business?.address?.trim() || '',
    customerName: input.customer?.fullName || input.customerName || 'Customer',
    customerWhatsapp,
    projectName: input.project.name,
    quantity: input.project.quantity ?? 1,
    paymentAmount: input.paymentAmount,
    paymentDate: input.paymentDate,
    paymentNotes: input.paymentNotes?.trim() || undefined,
    paymentIndex: input.paymentIndex,
    paymentTypeLabel,
    isFullSettlement,
    totalCharged,
    totalPaidAfterThis,
    remainingBalance,
    expectedDeliveryAt: input.project.expectedDeliveryAt,
  };
}

export function formatReceiptWhatsAppMessage(receipt: PaymentReceiptData): string {
  const qtyText = receipt.quantity > 1 ? ` (x${receipt.quantity} pcs)` : '';
  const lines: string[] = [
    '*PAYMENT RECEIPT*',
    `*${receipt.studioName}*`,
  ];

  if (receipt.studioPhone) lines.push(`Tel: ${receipt.studioPhone}`);
  if (receipt.studioAddress) lines.push(receipt.studioAddress);

  lines.push(
    '',
    `Receipt No: ${receipt.receiptNumber}`,
    `Date: ${formatLongDate(receipt.paymentDate)}`,
    `Customer: ${receipt.customerName}`,
    `Job: ${receipt.projectName}${qtyText}`,
    `Payment Type: ${receipt.paymentTypeLabel}`,
    '',
    `*Amount Paid Now:* ${formatNaira(receipt.paymentAmount)}`,
  );

  if (receipt.totalCharged > 0) {
    lines.push(`Total Charged: ${formatNaira(receipt.totalCharged)}`);
    lines.push(`Total Paid So Far: ${formatNaira(receipt.totalPaidAfterThis)}`);
    lines.push(
      receipt.remainingBalance === 0
        ? '*Balance Left:* ₦0 (PAID IN FULL)'
        : `*Balance Left:* ${formatNaira(receipt.remainingBalance)}`,
    );
  } else {
    lines.push(`Total Paid So Far: ${formatNaira(receipt.totalPaidAfterThis)}`);
  }

  if (receipt.expectedDeliveryAt && !receipt.isFullSettlement) {
    lines.push(`Expected Delivery: ${formatLongDate(receipt.expectedDeliveryAt)}`);
  }

  if (receipt.paymentNotes) {
    lines.push(`Note: ${receipt.paymentNotes}`);
  }

  lines.push('', 'Thank you for your patronage!');
  return lines.join('\n');
}

function formatPdfNaira(amount: number): string {
  return `NGN ${Math.abs(Math.round(amount)).toLocaleString('en-NG')}`;
}

export function downloadReceiptPdf(receipt: PaymentReceiptData): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a5',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const contentWidth = pageWidth - marginX * 2;
  const emerald: [number, number, number] = [12, 122, 27];
  const emeraldDark: [number, number, number] = [9, 86, 20];
  const ink: [number, number, number] = [23, 28, 25];
  const inkMuted: [number, number, number] = [90, 102, 94];
  const hairline: [number, number, number] = [220, 227, 222];
  const surfaceSoft: [number, number, number] = [245, 248, 245];

  doc.setFillColor(...emerald);
  doc.rect(0, 0, pageWidth, 4, 'F');

  let y = 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...ink);
  doc.text(receipt.studioName, marginX, y);

  doc.setFontSize(10);
  doc.setTextColor(...emeraldDark);
  doc.text('PAYMENT RECEIPT', pageWidth - marginX, y, { align: 'right' });

  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...inkMuted);
  if (receipt.studioPhone) {
    doc.text(receipt.studioPhone, marginX, y);
  }
  doc.text(receipt.receiptNumber, pageWidth - marginX, y, { align: 'right' });

  if (receipt.studioAddress) {
    y += 4;
    doc.text(receipt.studioAddress, marginX, y, { maxWidth: contentWidth * 0.65 });
  }

  y += 6;
  doc.setDrawColor(...hairline);
  doc.line(marginX, y, pageWidth - marginX, y);

  y += 7;
  doc.setFillColor(...surfaceSoft);
  doc.roundedRect(marginX, y, contentWidth, 24, 2.5, 2.5, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...inkMuted);
  doc.text('AMOUNT PAID NOW', marginX + 5, y + 7);
  doc.text(receipt.paymentTypeLabel.toUpperCase(), pageWidth - marginX - 5, y + 7, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...emeraldDark);
  doc.text(formatPdfNaira(receipt.paymentAmount), marginX + 5, y + 17);

  y += 32;
  const rows: Array<[string, string]> = [
    ['Date', formatLongDate(receipt.paymentDate)],
    ['Customer', receipt.customerName],
    [
      'Job',
      receipt.quantity > 1 ? `${receipt.projectName} (x${receipt.quantity})` : receipt.projectName,
    ],
    ['Payment Type', receipt.paymentTypeLabel],
  ];

  if (receipt.totalCharged > 0) {
    rows.push(['Total Charged', formatPdfNaira(receipt.totalCharged)]);
  }
  rows.push(['Total Paid So Far', formatPdfNaira(receipt.totalPaidAfterThis)]);
  if (receipt.totalCharged > 0) {
    rows.push([
      'Remaining Balance',
      receipt.remainingBalance === 0 ? 'NGN 0 (PAID IN FULL)' : formatPdfNaira(receipt.remainingBalance),
    ]);
  }
  if (receipt.paymentNotes) {
    rows.push(['Note', receipt.paymentNotes]);
  }

  rows.forEach(([label, value]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...inkMuted);
    doc.text(label, marginX, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...ink);
    doc.text(value, pageWidth - marginX, y, { align: 'right', maxWidth: contentWidth * 0.6 });
    y += 6.5;
  });

  y += 4;
  doc.setDrawColor(...hairline);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...inkMuted);
  doc.text('Thank you for your patronage!', pageWidth / 2, y, { align: 'center' });

  const safeSlug = receipt.customerName.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'Customer';
  const filename = `${receipt.receiptNumber}-${safeSlug}.pdf`;
  doc.save(filename);
  return filename;
}
