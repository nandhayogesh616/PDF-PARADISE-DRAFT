import { PDFDocument } from "pdf-lib";
import { CropSelection } from "@/components/CustomCropView";
import { SplitProgress } from "./pdfSplitter";

export const splitPDFCustom = async (
  file: File,
  cropSelection: CropSelection,
  onProgress?: (progress: SplitProgress) => void
): Promise<Blob[]> => {
  const { x, y, width, height, pageWidth, pageHeight } = cropSelection;
  
  // Calculate how many times the selection fits in the page
  const cols = Math.floor(pageWidth / width);
  const rows = Math.floor(pageHeight / height);
  const totalPages = rows * cols;

  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer);
  const [originalPage] = await pdfDoc.copyPages(pdfDoc, [0]);
  const originalSize = originalPage.getSize();

  // Calculate scale factor between rendered canvas and actual PDF
  const scaleX = originalSize.width / pageWidth;
  const scaleY = originalSize.height / pageHeight;

  const splitPDFs: Blob[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const newPdf = await PDFDocument.create();
      const [copiedPage] = await newPdf.copyPages(pdfDoc, [0]);

      // Calculate position in actual PDF coordinates
      const pdfX = col * width * scaleX;
      const pdfY = originalSize.height - (row + 1) * height * scaleY;
      const pdfWidth = width * scaleX;
      const pdfHeight = height * scaleY;

      // Set crop and media box
      copiedPage.setCropBox(pdfX, pdfY, pdfWidth, pdfHeight);
      copiedPage.setMediaBox(pdfX, pdfY, pdfWidth, pdfHeight);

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
