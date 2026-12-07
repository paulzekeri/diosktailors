import { jsPDF } from 'jspdf';
import autoTable, { type RowInput } from 'jspdf-autotable';

import type { BusinessProfile, Customer, Project } from '@/data';
import { formatLongDate, todayISO } from '@/lib/date';
import {
  buildStatementFileName,
  formatStatementPeriodLabel,
  type DateRangeStatementSummary,
} from './statement';
import { FINANCE_SOURCE_META, type ProjectReceivable } from './summary';

export interface GenerateStatementPdfInput {
  summary: DateRangeStatementSummary;
  business?: BusinessProfile | null;
  customers: ReadonlyArray<Customer>;
  projects: ReadonlyArray<Project>;
  receivables?: ReadonlyArray<ProjectReceivable>;
  includeReceivables?: boolean;
  generatedOn?: string;
}

/** Formats amounts with `NGN` instead of `₦` so built-in PDF fonts render crisply in every viewer. */
export function formatPdfNaira(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  return `NGN ${abs.toLocaleString('en-NG')}`;
}

export function createStatementPdfDocument(input: GenerateStatementPdfInput): {
  doc: jsPDF;
  filename: string;
} {
  const {
    summary,
    business,
    customers,
    projects,
    receivables = [],
    includeReceivables = false,
    generatedOn = todayISO(),
  } = input;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const emerald: [number, number, number] = [12, 122, 27];
  const emeraldDark: [number, number, number] = [9, 86, 20];
  const danger: [number, number, number] = [185, 28, 28];
  const ink: [number, number, number] = [23, 28, 25];
  const inkMuted: [number, number, number] = [90, 102, 94];
  const surfaceSoft: [number, number, number] = [245, 248, 245];
  const hairline: [number, number, number] = [220, 227, 222];

  // Top studio accent bar
  doc.setFillColor(...emerald);
  doc.rect(0, 0, pageWidth, 4, 'F');

  // Business header (left) & Statement meta (right)
  const studioName = business?.businessName?.trim() || 'DIOKS Fashion Studio';
  let headerY = 16;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...ink);
  doc.text(studioName, marginX, headerY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...emeraldDark);
  doc.text('INCOME & EXPENSE STATEMENT', pageWidth - marginX, headerY, { align: 'right' });

  headerY += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...inkMuted);

  const contactBits = [business?.phoneNumber || business?.whatsappNumber, business?.email]
    .filter((bit): bit is string => Boolean(bit && bit.trim()))
    .join('  |  ');
  if (contactBits) {
    doc.text(contactBits, marginX, headerY);
  }
  doc.text(`Period: ${formatStatementPeriodLabel(summary.fromDate, summary.toDate)}`, pageWidth - marginX, headerY, {
    align: 'right',
  });

  headerY += 4.5;
  if (business?.address?.trim()) {
    doc.text(business.address.trim(), marginX, headerY, { maxWidth: contentWidth * 0.52 });
  }
  const filterLabel =
    summary.filter === 'income'
      ? 'Income only'
      : summary.filter === 'expenses'
        ? 'Expenses only'
        : 'All entries';
  doc.text(`Generated: ${formatLongDate(generatedOn)}  |  ${filterLabel}  |  Currency: NGN`, pageWidth - marginX, headerY, {
    align: 'right',
  });

  const dividerY = headerY + 6;
  doc.setDrawColor(...hairline);
  doc.setLineWidth(0.3);
  doc.line(marginX, dividerY, pageWidth - marginX, dividerY);

  // 3-column summary cards
  const summaryY = dividerY + 6;
  const cardGap = 4;
  const cardWidth = (contentWidth - cardGap * 2) / 3;
  const cardHeight = 22;

  const netPrefix = summary.netProfit > 0 ? '+' : summary.netProfit < 0 ? '-' : '';
  const netLabel =
    summary.verdict === 'profit'
      ? 'NET PROFIT'
      : summary.verdict === 'loss'
        ? 'NET LOSS'
        : 'BREAK EVEN';
  const netColor: [number, number, number] =
    summary.verdict === 'loss' ? danger : summary.verdict === 'profit' ? emerald : ink;

  const cards: Array<{
    title: string;
    value: string;
    sub: string;
    color: [number, number, number];
  }> = [
    {
      title: 'MONEY IN (INCOME)',
      value: formatPdfNaira(summary.totalIncome),
      sub: `${summary.incomeCount} ${summary.incomeCount === 1 ? 'entry' : 'entries'}`,
      color: emerald,
    },
    {
      title: 'MONEY OUT (EXPENSES)',
      value: formatPdfNaira(summary.totalExpenses),
      sub: `${summary.expenseCount} ${summary.expenseCount === 1 ? 'entry' : 'entries'}`,
      color: danger,
    },
    {
      title: netLabel,
      value: `${netPrefix}${formatPdfNaira(summary.netProfit)}`,
      sub: `${summary.entryCount} total transactions`,
      color: netColor,
    },
  ];

  cards.forEach((card, idx) => {
    const x = marginX + idx * (cardWidth + cardGap);
    doc.setFillColor(...surfaceSoft);
    doc.setDrawColor(...hairline);
    doc.roundedRect(x, summaryY, cardWidth, cardHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...inkMuted);
    doc.text(card.title, x + 3.5, summaryY + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...card.color);
    doc.text(card.value, x + 3.5, summaryY + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...inkMuted);
    doc.text(card.sub, x + 3.5, summaryY + 18.5);
  });

  let nextY = summaryY + cardHeight + 6;
  if (summary.filter === 'all' && summary.totalIncome > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...inkMuted);
    doc.text(
      `Income breakdown: Customer job payments ${formatPdfNaira(summary.jobIncome)}  |  Other income ${formatPdfNaira(summary.otherIncome)}`,
      marginX,
      nextY,
    );
    nextY += 5;
  }

  // Transactions Ledger Table
  const customerNames = new Map(customers.map((c) => [c.id, c.fullName]));
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));

  const rows: RowInput[] = summary.entries.map((entry) => {
    const isIncome = entry.type === 'income';
    const description = entry.notes?.trim() ? `${entry.title}\n${entry.notes.trim()}` : entry.title;
    const customerName = entry.customerId ? customerNames.get(entry.customerId) : undefined;
    const projectName = entry.projectId ? projectNames.get(entry.projectId) : undefined;
    const sourceLabel = FINANCE_SOURCE_META[entry.source].shortLabel;
    const detailLine = [sourceLabel, projectName, customerName].filter(Boolean).join(' · ');

    return [
      formatLongDate(entry.entryDate),
      description,
      detailLine,
      isIncome ? formatPdfNaira(entry.amount) : '-',
      !isIncome ? formatPdfNaira(entry.amount) : '-',
    ];
  });

  autoTable(doc, {
    startY: nextY + 1,
    margin: { left: marginX, right: marginX, bottom: 18 },
    head: [['Date', 'Description', 'Source / Job', 'Money In', 'Money Out']],
    body: rows,
    foot: [
      [
        'Totals',
        `${summary.entryCount} transactions (${netLabel.toLowerCase()}: ${netPrefix}${formatPdfNaira(summary.netProfit)})`,
        '',
        formatPdfNaira(summary.totalIncome),
        formatPdfNaira(summary.totalExpenses),
      ],
    ],
    theme: 'grid',
    showFoot: 'lastPage',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      textColor: ink,
      lineColor: hairline,
      lineWidth: 0.2,
      cellPadding: { top: 2.8, right: 3, bottom: 2.8, left: 3 },
      valign: 'middle',
    },
    headStyles: {
      fillColor: emeraldDark,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    footStyles: {
      fillColor: surfaceSoft,
      textColor: ink,
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: [250, 252, 250],
    },
    columnStyles: {
      0: { cellWidth: 25 },
      1: { cellWidth: 63 },
      2: { cellWidth: 40, textColor: inkMuted },
      3: { cellWidth: 27, halign: 'right', fontStyle: 'bold', textColor: emerald },
      4: { cellWidth: 27, halign: 'right', fontStyle: 'bold', textColor: danger },
    },
    didParseCell: (data) => {
      if (data.section === 'foot' && data.column.index === 3) {
        data.cell.styles.halign = 'right';
        data.cell.styles.textColor = emerald;
      }
      if (data.section === 'foot' && data.column.index === 4) {
        data.cell.styles.halign = 'right';
        data.cell.styles.textColor = danger;
      }
    },
  });

  // Optional Customer Balances Owing appendix
  const lastTableEndY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? nextY + 30;
  if (includeReceivables && receivables.length > 0) {
    let appendixY = lastTableEndY + 9;
    if (appendixY > pageHeight - 40) {
      doc.addPage();
      appendixY = 18;
    }

    const totalOwing = receivables.reduce((acc, item) => acc + item.balance, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...ink);
    doc.text('Unpaid Customer Balances', marginX, appendixY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...danger);
    doc.text(`Total owing: ${formatPdfNaira(totalOwing)}`, pageWidth - marginX, appendixY, { align: 'right' });

    autoTable(doc, {
      startY: appendixY + 3,
      margin: { left: marginX, right: marginX, bottom: 18 },
      head: [['Job', 'Customer', 'Charged', 'Paid', 'Balance Owing']],
      body: receivables.map((item) => [
        item.project.name,
        item.customerName,
        formatPdfNaira(item.charged),
        formatPdfNaira(item.paid),
        formatPdfNaira(item.balance),
      ]),
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        textColor: ink,
        lineColor: hairline,
        lineWidth: 0.2,
        cellPadding: { top: 2.5, right: 3, bottom: 2.5, left: 3 },
      },
      headStyles: {
        fillColor: [110, 86, 36],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 56 },
        1: { cellWidth: 45 },
        2: { cellWidth: 27, halign: 'right' },
        3: { cellWidth: 27, halign: 'right' },
        4: { cellWidth: 27, halign: 'right', fontStyle: 'bold', textColor: danger },
      },
    });
  }

  // Page numbers & clean footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...inkMuted);
    doc.text(`${studioName} · Prepared with DIOKS FashionSuite`, marginX, pageHeight - 9);
    doc.text(`Page ${page} of ${totalPages}`, pageWidth - marginX, pageHeight - 9, { align: 'right' });
  }

  const filename = buildStatementFileName(business?.businessName, summary.fromDate, summary.toDate);
  return { doc, filename };
}

export function downloadStatementPdf(input: GenerateStatementPdfInput): string {
  const { doc, filename } = createStatementPdfDocument(input);
  doc.save(filename);
  return filename;
}
