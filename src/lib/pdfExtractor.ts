import { PDFDocument } from 'pdf-lib';

export interface ExtractionProgress {
  current: number;
  total: number;
  percentage: number;
  status: string;
}

export interface PageRange {
  start: number;
  end: number;
}

export const extractPages = async (
  file: File,
  pageRanges: PageRange[],
  onProgress?: (progress: ExtractionProgress) => void
): Promise<Blob> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const sourcePdf = await PDFDocument.load(arrayBuffer);
    const totalPages = sourcePdf.getPageCount();
    
    // Validate page ranges
    for (const range of pageRanges) {
      if (range.start < 1 || range.end > totalPages || range.start > range.end) {
        throw new Error(`Invalid page range: ${range.start}-${range.end}`);
      }
    }
    
    // Create new PDF
    const newPdf = await PDFDocument.create();
    
    // Calculate total pages to extract
    let totalToExtract = 0;
    for (const range of pageRanges) {
      totalToExtract += range.end - range.start + 1;
    }
    
    let currentProgress = 0;
    
    // Extract pages from each range
    for (const range of pageRanges) {
      for (let pageNum = range.start; pageNum <= range.end; pageNum++) {
        if (onProgress) {
          currentProgress++;
          onProgress({
            current: currentProgress,
            total: totalToExtract,
            percentage: Math.round((currentProgress / totalToExtract) * 100),
            status: `Extracting page ${pageNum}...`,
          });
        }
        
        const [copiedPage] = await newPdf.copyPages(sourcePdf, [pageNum - 1]);
        newPdf.addPage(copiedPage);
      }
    }
    
    if (onProgress) {
      onProgress({
        current: totalToExtract,
        total: totalToExtract,
        percentage: 100,
        status: 'Finalizing PDF...',
      });
    }
    
    const pdfBytes = await newPdf.save();
    return new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
  } catch (error) {
    console.error('Error extracting pages:', error);
    throw new Error('Failed to extract pages. Please check your page ranges.');
  }
};

export const downloadExtractedPDF = (blob: Blob, filename: string = 'extracted.pdf') => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const parsePageRanges = (input: string, maxPages: number): PageRange[] => {
  const ranges: PageRange[] = [];
  const parts = input.split(',').map(p => p.trim()).filter(p => p);
  
  for (const part of parts) {
    if (part.includes('-')) {
      const [start, end] = part.split('-').map(n => parseInt(n.trim(), 10));
      if (isNaN(start) || isNaN(end)) {
        throw new Error(`Invalid range: ${part}`);
      }
      ranges.push({ start, end });
    } else {
      const num = parseInt(part, 10);
      if (isNaN(num)) {
        throw new Error(`Invalid page number: ${part}`);
      }
      ranges.push({ start: num, end: num });
    }
  }
  
  return ranges;
};
