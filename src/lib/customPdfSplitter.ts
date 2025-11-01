import { PDFDocument } from "pdf-lib";
import { CropSelection } from "@/components/CustomCropView";
import { SplitProgress } from "./pdfSplitter";

export const splitPDFCustom = async (
  file: File,
  cropSelection: CropSelection,
  onProgress?: (progress: SplitProgress) => void,
  combineIntoOne: boolean = false
): Promise<Blob[]> => {
  const { x, y, width, height, pageWidth, pageHeight, individualBoxes } = cropSelection;
  
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer);
  const [originalPage] = await pdfDoc.copyPages(pdfDoc, [0]);
  const originalSize = originalPage.getSize();

  // Calculate scale factor between rendered canvas and actual PDF
  const scaleX = originalSize.width / pageWidth;
  const scaleY = originalSize.height / pageHeight;

  // Use individual boxes if available, otherwise calculate grid
  let boxes: Array<{x: number, y: number, width: number, height: number}> = [];
  
  if (individualBoxes && individualBoxes.length > 0) {
    boxes = individualBoxes;
    console.log('📦 Using manual adjusted boxes:', boxes.length);
  } else {
    // Calculate how many times the selection fits starting from the selection position
    const remainingWidth = pageWidth - x;
    const remainingHeight = pageHeight - y;
    const cols = Math.floor(remainingWidth / width);
    const rows = Math.floor(remainingHeight / height);
    
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        boxes.push({
          x: x + (col * width),
          y: y + (row * height),
          width,
          height
        });
      }
    }
  }

  const totalPages = boxes.length;

  console.log('📄 PDF Splitting Info:');
  console.log('  Selection: x=' + x + ', y=' + y + ', w=' + width + ', h=' + height);
  console.log('  Canvas size: ' + pageWidth + 'x' + pageHeight);
  console.log('  PDF size: ' + originalSize.width + 'x' + originalSize.height);
  console.log('  Scale: ' + scaleX + 'x' + scaleY);
  console.log('  Total pages: ' + totalPages);
  console.log('  Combine into one: ' + combineIntoOne);

  if (combineIntoOne) {
    // Create ONE PDF with all pages
    const combinedPdf = await PDFDocument.create();

    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      const [copiedPage] = await combinedPdf.copyPages(pdfDoc, [0]);

      // Convert canvas coordinates to PDF coordinates
      const pdfX = box.x * scaleX;
      const pdfY = originalSize.height - (box.y + box.height) * scaleY;
      const pdfWidth = box.width * scaleX;
      const pdfHeight = box.height * scaleY;

      if (i === 0) {
        console.log('📍 First page crop:');
        console.log('  Canvas coords: (' + box.x + ', ' + box.y + ')');
        console.log('  PDF coords: (' + pdfX + ', ' + pdfY + ')');
        console.log('  Size: ' + pdfWidth + 'x' + pdfHeight);
      }

      // Set crop and media box
      copiedPage.setCropBox(pdfX, pdfY, pdfWidth, pdfHeight);
      copiedPage.setMediaBox(pdfX, pdfY, pdfWidth, pdfHeight);

      combinedPdf.addPage(copiedPage);

      if (onProgress) {
        onProgress({
          current: i + 1,
          total: totalPages,
          percentage: Math.round(((i + 1) / totalPages) * 100),
        });
      }
    }

    const pdfBytes = await combinedPdf.save();
    const arrayBuffer = pdfBytes.buffer as ArrayBuffer;
    const blob = new Blob([arrayBuffer], { type: "application/pdf" });
    console.log('✅ Combined PDF created with ' + totalPages + ' pages');
    return [blob]; // Return array with single combined PDF
  } else {
    // Create separate PDFs (original behavior)
    const splitPDFs: Blob[] = [];

    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      const newPdf = await PDFDocument.create();
      const [copiedPage] = await newPdf.copyPages(pdfDoc, [0]);

      // Convert canvas coordinates to PDF coordinates
      const pdfX = box.x * scaleX;
      const pdfY = originalSize.height - (box.y + box.height) * scaleY;
      const pdfWidth = box.width * scaleX;
      const pdfHeight = box.height * scaleY;

      if (i === 0) {
        console.log('📍 First page crop:');
        console.log('  Canvas coords: (' + box.x + ', ' + box.y + ')');
        console.log('  PDF coords: (' + pdfX + ', ' + pdfY + ')');
        console.log('  Size: ' + pdfWidth + 'x' + pdfHeight);
      }

      // Set crop and media box
      copiedPage.setCropBox(pdfX, pdfY, pdfWidth, pdfHeight);
      copiedPage.setMediaBox(pdfX, pdfY, pdfWidth, pdfHeight);

      newPdf.addPage(copiedPage);

      const pdfBytes = await newPdf.save();
      const arrayBuffer = pdfBytes.buffer as ArrayBuffer;
      const blob = new Blob([arrayBuffer], { type: "application/pdf" });
      splitPDFs.push(blob);

      if (onProgress) {
        onProgress({
          current: i + 1,
          total: totalPages,
          percentage: Math.round(((i + 1) / totalPages) * 100),
        });
      }
    }

    return splitPDFs;
  }
};
