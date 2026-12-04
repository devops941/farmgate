import { jsPDF } from "jspdf";

export interface PdfReportRow {
  col1: string;
  col2: string;
  col3: string;
  col4: string;
}

/**
 * Generates a formatted PDF report buffer using jsPDF.
 */
export function generateSimplePdfReport(
  title: string,
  subtitle: string,
  headers: [string, string, string, string],
  rows: PdfReportRow[]
): Uint8Array {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(title, 14, 18);
  doc.setFontSize(10);
  doc.text(subtitle, 14, 25);

  let y = 36;
  doc.setFont("helvetica", "bold");
  doc.text(headers[0], 14, y);
  doc.text(headers[1], 74, y);
  doc.text(headers[2], 124, y);
  doc.text(headers[3], 164, y);
  doc.line(14, y + 2, 196, y + 2);

  doc.setFont("helvetica", "normal");
  y += 9;

  for (const row of rows.slice(0, 35)) {
    doc.text(row.col1.slice(0, 28), 14, y);
    doc.text(row.col2.slice(0, 22), 74, y);
    doc.text(row.col3.slice(0, 18), 124, y);
    doc.text(row.col4.slice(0, 18), 164, y);
    y += 7;
    if (y > 275) {
      doc.addPage();
      y = 20;
    }
  }

  return new Uint8Array(doc.output("arraybuffer"));
}
