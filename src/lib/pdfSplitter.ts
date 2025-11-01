import { PDFDocument } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { GridConfig } from "@/components/GridSelector";

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export interface SplitProgress {
  current: number;
  total: number;
  percentage: number;
}

export const splitPDF = async (
  file: File,
  gridConfig: GridConfig,
  onProgress?: (progress: SplitProgress) => void
): Promise<Blob[]> => {
  const { rows, cols } = gridConfig;
  const totalPages = rows * cols;
  const arrayBuffer = await file.arrayBuffer();

  // Load the original PDF
  const pdfDoc = await PDFDocument.load(arrayBuffer);
  const [page] = await pdfDoc.copyPages(pdfDoc, [0]);
  const { width, height } = page.getSize();

  const cellWidth = width / cols;
  const cellHeight = height / rows;

  const splitPDFs: Blob[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const newPdf = await PDFDocument.create();
      const [copiedPage] = await newPdf.copyPages(pdfDoc, [0]);

      // Calculate the viewport for this cell
      const x = col * cellWidth;
      const y = height - (row + 1) * cellHeight; // PDF coordinates start from bottom

      // Set the page to show only this cell
      copiedPage.setCropBox(x, y, cellWidth, cellHeight);
      copiedPage.setMediaBox(x, y, cellWidth, cellHeight);

      newPdf.addPage(copiedPage);

      const pdfBytes = await newPdf.save();
      const arrayBuffer = pdfBytes.buffer as ArrayBuffer;
      const blob = new Blob([arrayBuffer], { type: "application/pdf" });
      splitPDFs.push(blob);

      if (onProgress) {
        const current = row * cols + col + 1;
        onProgress({
          current,
          total: totalPages,
          percentage: Math.round((current / totalPages) * 100),
        });
      }
    }
  }

  return splitPDFs;
};

export const downloadAsZip = async (
  files: Blob[],
  originalFileName: string
) => {
  const zip = new JSZip();
  const baseName = originalFileName.replace(".pdf", "");

  files.forEach((blob, index) => {
    const fileName = `${baseName}_page-${index + 1}.pdf`;
    zip.file(fileName, blob);
  });

  const zipBlob = await zip.generateAsync({ type: "blob" });
  saveAs(zipBlob, `${baseName}_split.zip`);
};

export const downloadIndividual = (
  files: Blob[],
  originalFileName: string
) => {
  const baseName = originalFileName.replace(".pdf", "");

  files.forEach((blob, index) => {
    const fileName = `${baseName}_page-${index + 1}.pdf`;
    saveAs(blob, fileName);
  });
};
