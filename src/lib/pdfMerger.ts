import { PDFDocument } from 'pdf-lib';

export interface MergeProgress {
  current: number;
  total: number;
  percentage: number;
  status: string;
}

export const mergePDFs = async (
  files: File[],
  onProgress?: (progress: MergeProgress) => void
): Promise<Blob> => {
  try {
    // Create a new PDF document
    const mergedPdf = await PDFDocument.create();
    
    const total = files.length;
    
    // Process each file
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      // Update progress
      if (onProgress) {
        onProgress({
          current: i + 1,
          total,
          percentage: Math.round(((i + 1) / total) * 100),
          status: `Processing ${file.name}...`
        });
      }
      
      // Load the PDF file
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      
      // Copy all pages from this PDF
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      
      // Add each page to the merged document
      copiedPages.forEach((page) => {
        mergedPdf.addPage(page);
      });
    }
    
    // Save the merged PDF
    if (onProgress) {
      onProgress({
        current: total,
        total,
        percentage: 100,
        status: 'Finalizing merged PDF...'
      });
    }
    
    const mergedPdfBytes = await mergedPdf.save();
    return new Blob([new Uint8Array(mergedPdfBytes)], { type: 'application/pdf' });
    
  } catch (error) {
    console.error('Error merging PDFs:', error);
    throw new Error('Failed to merge PDFs. Please ensure all files are valid PDFs.');
  }
};

export const downloadMergedPDF = (blob: Blob, filename: string = 'merged.pdf') => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
