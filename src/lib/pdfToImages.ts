import { pdfjsLib } from "./pdfConfig";

export interface ConversionProgress {
  current: number;
  total: number;
  percentage: number;
  status: string;
}

export type ImageFormat = 'png' | 'jpeg';

export interface ImageConversionOptions {
  format: ImageFormat;
  quality?: number; // 0-1 for JPEG quality
  scale?: number; // Scale factor for resolution (default: 2)
}

export interface ConvertedImage {
  blob: Blob;
  dataUrl: string;
  pageNumber: number;
  width: number;
  height: number;
}

export const convertPDFToImages = async (
  file: File,
  options: ImageConversionOptions,
  onProgress?: (progress: ConversionProgress) => void
): Promise<ConvertedImage[]> => {
  try {
    const { format = 'png', quality = 0.95, scale = 2 } = options;
    
    // Load the PDF
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const totalPages = pdf.numPages;
    
    const images: ConvertedImage[] = [];

    // Convert each page
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      if (onProgress) {
        onProgress({
          current: pageNum,
          total: totalPages,
          percentage: Math.round((pageNum / totalPages) * 100),
          status: `Converting page ${pageNum} of ${totalPages}...`
        });
      }

      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale });

      // Create canvas
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      if (!context) {
        throw new Error('Failed to get canvas context');
      }

      canvas.width = viewport.width;
      canvas.height = viewport.height;

      // Render PDF page to canvas
      await page.render({
        canvasContext: context,
        viewport: viewport,
      } as any).promise;

      // Convert canvas to blob
      const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Failed to convert canvas to blob'));
            }
          },
          mimeType,
          format === 'jpeg' ? quality : undefined
        );
      });

      // Create data URL for preview
      const dataUrl = canvas.toDataURL(mimeType, format === 'jpeg' ? quality : undefined);

      images.push({
        blob,
        dataUrl,
        pageNumber: pageNum,
        width: viewport.width,
        height: viewport.height,
      });
    }

    if (onProgress) {
      onProgress({
        current: totalPages,
        total: totalPages,
        percentage: 100,
        status: 'Conversion complete!'
      });
    }

    return images;
  } catch (error) {
    console.error('Error converting PDF to images:', error);
    throw new Error('Failed to convert PDF to images. Please ensure the file is a valid PDF.');
  }
};

export const downloadImage = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const downloadAllImages = async (images: ConvertedImage[], baseFilename: string, format: ImageFormat) => {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();

  images.forEach((image, index) => {
    const filename = `${baseFilename}_page_${image.pageNumber}.${format}`;
    zip.file(filename, image.blob);
  });

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${baseFilename}_images.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
