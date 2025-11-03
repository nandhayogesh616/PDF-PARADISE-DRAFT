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

// Flexible merge utility that accepts various input types:
// - File | Blob
// - ArrayBuffer
// - Uint8Array
// - string (treated as a URL to fetch)
export const mergePDFInputs = async (
  inputs: (File | Blob | ArrayBuffer | Uint8Array | string)[],
  onProgress?: (progress: MergeProgress) => void
): Promise<Blob> => {
  try {
    const mergedPdf = await PDFDocument.create();
    const total = inputs.length;

    for (let i = 0; i < inputs.length; i++) {
      const input = inputs[i];

      if (onProgress) {
        onProgress({
          current: i + 1,
          total,
          percentage: Math.round(((i + 1) / total) * 100),
          status: `Processing input ${i + 1} of ${total}`,
        });
      }

      let arrayBuffer: ArrayBuffer;

      if (typeof input === 'string') {
        const res = await fetch(input);
        if (!res.ok) throw new Error(`Failed to fetch ${input}: ${res.status}`);
        arrayBuffer = await res.arrayBuffer();
      } else if (input instanceof File || input instanceof Blob) {
        arrayBuffer = await input.arrayBuffer();
      } else if (input instanceof Uint8Array) {
        // Copy the underlying bytes into an ArrayBuffer view
        arrayBuffer = (input.buffer as ArrayBuffer).slice(input.byteOffset, input.byteOffset + input.byteLength);
      } else if (input instanceof ArrayBuffer) {
        arrayBuffer = input;
      } else {
        throw new Error('Unsupported input type for mergePDFInputs');
      }

      const pdf = await PDFDocument.load(arrayBuffer);
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      copiedPages.forEach((page) => mergedPdf.addPage(page));
    }

    if (onProgress) {
      onProgress({ current: total, total, percentage: 100, status: 'Finalizing merged PDF...' });
    }

    const mergedPdfBytes = await mergedPdf.save();
    return new Blob([new Uint8Array(mergedPdfBytes)], { type: 'application/pdf' });
  } catch (error) {
    console.error('Error merging PDF inputs:', error);
    throw new Error('Failed to merge PDF inputs.');
  }
};

// Helper to return the merged PDF as a Uint8Array
export const mergePDFInputsToUint8Array = async (
  inputs: (File | Blob | ArrayBuffer | Uint8Array | string)[],
  onProgress?: (progress: MergeProgress) => void
): Promise<Uint8Array> => {
  const blob = await mergePDFInputs(inputs, onProgress);
  const ab = await blob.arrayBuffer();
  return new Uint8Array(ab);
};
