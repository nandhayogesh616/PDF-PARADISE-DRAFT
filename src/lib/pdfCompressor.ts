import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import { pdfjsLib as pdfjs } from './pdfConfig';

export interface CompressionProgress {
  percentage: number;
  status: string;
}

export interface CompressionOptions {
  imageQuality?: number; // 0-1 for JPEG quality
  removeMetadata?: boolean;
  removeAnnotations?: boolean;
}

export const compressPDF = async (
  file: File,
  options: CompressionOptions = {},
  onProgress?: (progress: CompressionProgress) => void
): Promise<{ blob: Blob; originalSize: number; compressedSize: number; ratio: number }> => {
  try {
    const { imageQuality = 0.7, removeMetadata = true } = options;
    
    if (onProgress) {
      onProgress({ percentage: 10, status: 'Loading PDF...' });
    }
    
    const arrayBuffer = await file.arrayBuffer();
    const originalSize = arrayBuffer.byteLength;
    
    if (onProgress) {
      onProgress({ percentage: 20, status: 'Analyzing PDF structure...' });
    }
    
    // Load with pdfjs to extract images
    const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
    const pdfDocument = await loadingTask.promise;
    const numPages = pdfDocument.numPages;
    
    if (onProgress) {
      onProgress({ percentage: 30, status: 'Creating optimized PDF...' });
    }
    
    // Create new PDF document
    const newPdfDoc = await PDFDocument.create();
    
    // Process each page
    for (let i = 1; i <= numPages; i++) {
      if (onProgress) {
        const pageProgress = 30 + (i / numPages) * 50;
        onProgress({ 
          percentage: Math.round(pageProgress), 
          status: `Processing page ${i} of ${numPages}...` 
        });
      }
      
      const page = await pdfDocument.getPage(i);
      const viewport = page.getViewport({ scale: 1.0 });
      
      // Create canvas to render page
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      if (!context) continue;
      
      // Adjust canvas size based on quality setting
      const scale = Math.max(0.5, imageQuality); // Scale between 0.5 and 1.0
      canvas.width = viewport.width * scale;
      canvas.height = viewport.height * scale;
      
      // Render page to canvas
      await page.render({
        canvasContext: context,
        viewport: page.getViewport({ scale }),
        canvas
      }).promise;
      
      // Convert canvas to JPEG with quality setting
      const imageDataUrl = canvas.toDataURL('image/jpeg', imageQuality);
      const imageBytes = dataURLToBytes(imageDataUrl);
      
      // Embed image in new PDF
      const pdfPage = newPdfDoc.addPage([viewport.width, viewport.height]);
      const jpgImage = await newPdfDoc.embedJpg(imageBytes);
      
      pdfPage.drawImage(jpgImage, {
        x: 0,
        y: 0,
        width: viewport.width,
        height: viewport.height,
      });
    }
    
    if (onProgress) {
      onProgress({ percentage: 85, status: 'Optimizing metadata...' });
    }
    
    // Remove metadata if requested
    if (removeMetadata) {
      newPdfDoc.setTitle('');
      newPdfDoc.setAuthor('');
      newPdfDoc.setSubject('');
      newPdfDoc.setKeywords([]);
      newPdfDoc.setProducer('PDF Paradise');
      newPdfDoc.setCreator('PDF Paradise Compressor');
    }
    
    if (onProgress) {
      onProgress({ percentage: 90, status: 'Saving compressed PDF...' });
    }
    
    // Save with compression options
    const pdfBytes = await newPdfDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
    });
    
    const compressedSize = pdfBytes.byteLength;
    const ratio = ((originalSize - compressedSize) / originalSize) * 100;
    
    if (onProgress) {
      onProgress({ percentage: 100, status: 'Compression complete!' });
    }
    
    return {
      blob: new Blob([new Uint8Array(pdfBytes.buffer as ArrayBuffer)], { type: 'application/pdf' }),
      originalSize,
      compressedSize,
      ratio: Math.max(0, ratio),
    };
  } catch (error) {
    console.error('Error compressing PDF:', error);
    throw new Error('Failed to compress PDF. Please try again.');
  }
};

// Helper function to convert data URL to Uint8Array
function dataURLToBytes(dataURL: string): Uint8Array {
  const base64 = dataURL.split(',')[1];
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export const downloadCompressedPDF = (blob: Blob, filename: string = 'compressed.pdf') => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};
