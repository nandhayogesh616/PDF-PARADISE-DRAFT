import { PDFDocument } from 'pdf-lib';

export interface ImageFile {
  file: File;
  dataUrl: string;
  width: number;
  height: number;
}

export interface ConversionProgress {
  current: number;
  total: number;
  percentage: number;
  status: string;
}

export interface ImageToPDFOptions {
  pageSize?: 'fit' | 'a4' | 'letter';
  margin?: number; // in points (1 point = 1/72 inch)
  quality?: number; // 0-1 for JPEG compression
}

const PAGE_SIZES = {
  a4: { width: 595, height: 842 }, // A4 in points
  letter: { width: 612, height: 792 }, // Letter in points
};

export const loadImageAsDataUrl = (file: File): Promise<ImageFile> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const img = new Image();
      
      img.onload = () => {
        resolve({
          file,
          dataUrl,
          width: img.width,
          height: img.height,
        });
      };
      
      img.onerror = () => {
        reject(new Error(`Failed to load image: ${file.name}`));
      };
      
      img.src = dataUrl;
    };
    
    reader.onerror = () => {
      reject(new Error(`Failed to read file: ${file.name}`));
    };
    
    reader.readAsDataURL(file);
  });
};

export const convertImagesToPDF = async (
  images: ImageFile[],
  options: ImageToPDFOptions = {},
  onProgress?: (progress: ConversionProgress) => void
): Promise<Blob> => {
  try {
    const { pageSize = 'fit', margin = 20, quality = 0.95 } = options;
    
    const pdfDoc = await PDFDocument.create();
    const total = images.length;

    for (let i = 0; i < images.length; i++) {
      const imageFile = images[i];
      
      if (onProgress) {
        onProgress({
          current: i + 1,
          total,
          percentage: Math.round(((i + 1) / total) * 100),
          status: `Processing ${imageFile.file.name}...`,
        });
      }

      // Embed the image
      let image;
      const imageBytes = await imageFile.file.arrayBuffer();
      
      if (imageFile.file.type === 'image/png') {
        image = await pdfDoc.embedPng(imageBytes);
      } else if (imageFile.file.type === 'image/jpeg' || imageFile.file.type === 'image/jpg') {
        image = await pdfDoc.embedJpg(imageBytes);
      } else {
        // For other formats, convert to PNG via canvas
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = imageFile.dataUrl;
        });
        
        canvas.width = img.width;
        canvas.height = img.height;
        ctx?.drawImage(img, 0, 0);
        
        const pngDataUrl = canvas.toDataURL('image/png');
        const pngBytes = await fetch(pngDataUrl).then(r => r.arrayBuffer());
        image = await pdfDoc.embedPng(pngBytes);
      }

      // Calculate page dimensions
      let pageWidth: number;
      let pageHeight: number;

      if (pageSize === 'fit') {
        // Fit to image size
        pageWidth = imageFile.width + (margin * 2);
        pageHeight = imageFile.height + (margin * 2);
      } else {
        // Use standard page size
        const size = PAGE_SIZES[pageSize];
        pageWidth = size.width;
        pageHeight = size.height;
      }

      const page = pdfDoc.addPage([pageWidth, pageHeight]);

      // Calculate image dimensions to fit on page with margins
      const availableWidth = pageWidth - (margin * 2);
      const availableHeight = pageHeight - (margin * 2);

      let imgWidth = image.width;
      let imgHeight = image.height;

      // Scale image to fit within available space
      const widthRatio = availableWidth / imgWidth;
      const heightRatio = availableHeight / imgHeight;
      const scale = Math.min(widthRatio, heightRatio);

      if (pageSize !== 'fit') {
        imgWidth = imgWidth * scale;
        imgHeight = imgHeight * scale;
      }

      // Center the image on the page
      const x = (pageWidth - imgWidth) / 2;
      const y = (pageHeight - imgHeight) / 2;

      page.drawImage(image, {
        x,
        y,
        width: imgWidth,
        height: imgHeight,
      });
    }

    if (onProgress) {
      onProgress({
        current: total,
        total,
        percentage: 100,
        status: 'Finalizing PDF...',
      });
    }

    const pdfBytes = await pdfDoc.save();
    return new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
  } catch (error) {
    console.error('Error converting images to PDF:', error);
    throw new Error('Failed to convert images to PDF. Please ensure all files are valid images.');
  }
};

export const downloadPDF = (blob: Blob, filename: string = 'images.pdf') => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
