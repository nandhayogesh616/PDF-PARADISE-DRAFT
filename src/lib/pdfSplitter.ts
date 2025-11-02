import { PDFDocument } from "pdf-lib";
import { pdfjsLib } from "@/lib/pdfConfig";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { GridConfig } from "@/components/GridSelector";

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
  const baseName = originalFileName.replace(".pdf", "");
  const zip = new JSZip();

  files.forEach((blob, index) => {
    const fileName = `${baseName}_page-${index + 1}.pdf`;
    zip.file(fileName, blob);
  });

  const zipBlob = await zip.generateAsync({ type: "blob" });
  
  // Check if File System Access API is supported
  if ('showSaveFilePicker' in window) {
    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: `${baseName}_split.zip`,
        types: [{
          description: 'ZIP Archive',
          accept: { 'application/zip': ['.zip'] },
        }],
      });
      
      const writable = await handle.createWritable();
      await writable.write(zipBlob);
      await writable.close();
      return;
    } catch (err: any) {
      // User cancelled or error occurred, fall back to saveAs
      if (err.name !== 'AbortError') {
        console.error('Error saving file:', err);
      }
    }
  }
  
  // Fallback to file-saver
  saveAs(zipBlob, `${baseName}_split.zip`);
};

export const downloadIndividual = async (
  files: Blob[],
  originalFileName: string
) => {
  const baseName = originalFileName.replace(".pdf", "");

  // Check if File System Access API is supported
  if ('showDirectoryPicker' in window) {
    try {
      const dirHandle = await (window as any).showDirectoryPicker({
        mode: 'readwrite',
      });
      
      for (let index = 0; index < files.length; index++) {
        const fileName = `${baseName}_page-${index + 1}.pdf`;
        const fileHandle = await dirHandle.getFileHandle(fileName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(files[index]);
        await writable.close();
      }
      return;
    } catch (err: any) {
      // User cancelled or error occurred, fall back to saveAs
      if (err.name !== 'AbortError') {
        console.error('Error saving files:', err);
      }
    }
  }
  
  // Fallback to file-saver (downloads will happen sequentially)
  files.forEach((blob, index) => {
    const fileName = `${baseName}_page-${index + 1}.pdf`;
    saveAs(blob, fileName);
  });
};
