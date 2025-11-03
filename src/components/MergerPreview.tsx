import { useEffect, useRef, useState } from "react";
import { pdfjsLib } from "@/lib/pdfConfig";
import { Card } from "@/components/ui/card";

interface MergerPreviewProps {
  file: File;
}

export const MergerPreview = ({ file }: MergerPreviewProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const renderPDF = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const page = await pdf.getPage(1);

        const canvas = canvasRef.current;
        if (!canvas) {
          throw new Error("Canvas element not found");
        }

        // Calculate scale to fit preview area
        const containerWidth = 800;
        const originalViewport = page.getViewport({ scale: 1 });
        const scale = Math.min(2, containerWidth / originalViewport.width);
        
        const viewport = page.getViewport({ scale });
        const context = canvas.getContext("2d");
        
        if (!context) {
          throw new Error("Could not get canvas context");
        }

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({
          canvasContext: context,
          viewport: viewport,
        } as any).promise;

      } catch (error) {
        console.error("Error rendering PDF:", error);
        setError(error instanceof Error ? error.message : "Failed to render PDF");
      } finally {
        setLoading(false);
      }
    };

    renderPDF();
  }, [file]);

  return (
    <div className="flex items-center justify-center bg-gray-50 rounded-xl p-4 min-h-[500px] w-full overflow-auto">
      {loading && (
        <div className="text-gray-500 font-medium">Loading preview...</div>
      )}
      {error && (
        <div className="text-red-500 font-medium">
          Error loading PDF: {error}
        </div>
      )}
      <canvas 
        ref={canvasRef}
        className={`w-full h-auto shadow-xl rounded-lg ${loading ? 'hidden' : 'block'}`}
        style={{ 
          display: loading ? 'none' : 'block',
          maxHeight: 'none',
          maxWidth: '100%'
        }}
      />
    </div>
  );
};