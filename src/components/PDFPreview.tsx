import { useEffect, useRef, useState } from "react";
import { pdfjsLib } from "@/lib/pdfConfig";
import { Card } from "@/components/ui/card";
import { GridConfig } from "./GridSelector";

interface PDFPreviewProps {
  file: File;
  gridConfig: GridConfig | null;
}

export const PDFPreview = ({ file, gridConfig }: PDFPreviewProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const renderPDF = async () => {
      console.log("🎨 PDFPreview: Starting render...", { file: file.name, gridConfig });
      setLoading(true);
      try {
        console.log("📄 PDFPreview: Reading file...");
        const arrayBuffer = await file.arrayBuffer();
        console.log("✅ PDFPreview: File read, loading PDF document...");
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        console.log("✅ PDFPreview: PDF loaded, getting first page...");
        const page = await pdf.getPage(1);
        console.log("✅ PDFPreview: Page loaded");

        const canvas = canvasRef.current;
        if (!canvas) {
          console.error("❌ PDFPreview: Canvas not found!");
          return;
        }
        console.log("✅ PDFPreview: Canvas found");

        // Calculate a better scale to fit the preview area - LARGER SIZE
        const containerWidth = 1200; // Increased from 800 for bigger preview
        const originalViewport = page.getViewport({ scale: 1 });
        const scale = Math.min(3, containerWidth / originalViewport.width); // Increased max scale to 3
        
        const viewport = page.getViewport({ scale });
        const context = canvas.getContext("2d");
        if (!context) {
          console.error("❌ PDFPreview: Could not get canvas context!");
          return;
        }

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        console.log("📐 PDFPreview: Canvas sized:", viewport.width, "x", viewport.height, "scale:", scale);

        console.log("🖼️ PDFPreview: Rendering PDF to canvas...");
        await page.render({
          canvasContext: context,
          viewport: viewport,
        } as any).promise;
        console.log("✅ PDFPreview: PDF rendered successfully");

        // Draw grid overlay if config is selected
        if (gridConfig) {
          console.log("📐 PDFPreview: Drawing grid overlay...", gridConfig);
          const { rows, cols } = gridConfig;
          const cellWidth = viewport.width / cols;
          const cellHeight = viewport.height / rows;

          // Thicker, more visible grid lines
          context.strokeStyle = "rgba(0, 0, 0, 0.7)";
          context.lineWidth = 4;

          // Draw vertical lines
          for (let i = 1; i < cols; i++) {
            context.beginPath();
            context.moveTo(i * cellWidth, 0);
            context.lineTo(i * cellWidth, viewport.height);
            context.stroke();
          }

          // Draw horizontal lines
          for (let i = 1; i < rows; i++) {
            context.beginPath();
            context.moveTo(0, i * cellHeight);
            context.lineTo(viewport.width, i * cellHeight);
            context.stroke();
          }

          // Larger, more visible page numbers
          context.fillStyle = "rgba(0, 0, 0, 0.9)";
          const fontSize = Math.max(32, Math.min(cellWidth, cellHeight) * 0.15);
          context.font = `bold ${fontSize}px sans-serif`;
          context.textAlign = "center";
          context.textBaseline = "middle";

          let pageNum = 1;
          for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
              const x = col * cellWidth + cellWidth / 2;
              const y = row * cellHeight + cellHeight / 2;
              
              // Add white background circle for better contrast
              context.fillStyle = "rgba(255, 255, 255, 0.9)";
              context.beginPath();
              context.arc(x, y, fontSize * 1.2, 0, Math.PI * 2);
              context.fill();
              
              // Draw the number
              context.fillStyle = "rgba(0, 0, 0, 0.9)";
              context.fillText(pageNum.toString(), x, y);
              pageNum++;
            }
          }
          console.log("✅ PDFPreview: Grid overlay complete");
        }
      } catch (error) {
        console.error("❌ PDFPreview: Error rendering PDF:", error);
      } finally {
        setLoading(false);
        console.log("✅ PDFPreview: Render complete, loading:", false);
      }
    };

    renderPDF();
  }, [file, gridConfig]);

  return (
    <Card className="p-8 space-y-6">
      <div className="space-y-2">
        <h3 className="text-2xl font-bold text-gray-900">Preview</h3>
        <p className="text-base text-gray-600">
          {gridConfig
            ? `Split into ${gridConfig.rows * gridConfig.cols} pages`
            : "Select a grid layout to see split preview"}
        </p>
      </div>

      <div className="flex items-center justify-center bg-gray-50 rounded-2xl p-8 min-h-[700px] w-full overflow-auto">
        <canvas 
          ref={canvasRef} 
          className={`w-full h-auto shadow-2xl rounded-lg ${loading ? 'hidden' : 'block'}`}
          style={{ display: loading ? 'none' : 'block', maxHeight: 'none', maxWidth: '100%' }}
        />
        {loading && (
          <div className="text-gray-500 text-base font-medium">Loading preview...</div>
        )}
      </div>
    </Card>
  );
};
