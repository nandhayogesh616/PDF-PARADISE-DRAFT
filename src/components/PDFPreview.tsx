import { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import { Card } from "@/components/ui/card";
import { GridConfig } from "./GridSelector";

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

interface PDFPreviewProps {
  file: File;
  gridConfig: GridConfig | null;
}

export const PDFPreview = ({ file, gridConfig }: PDFPreviewProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const renderPDF = async () => {
      setLoading(true);
      try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const page = await pdf.getPage(1);

        const canvas = canvasRef.current;
        if (!canvas) return;

        const viewport = page.getViewport({ scale: 1.5 });
        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({
          canvasContext: context,
          viewport: viewport,
        } as any).promise;

        // Draw grid overlay if config is selected
        if (gridConfig) {
          const { rows, cols } = gridConfig;
          const cellWidth = viewport.width / cols;
          const cellHeight = viewport.height / rows;

          context.strokeStyle = "rgba(0, 123, 255, 0.6)";
          context.lineWidth = 3;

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

          // Draw page numbers
          context.fillStyle = "rgba(0, 123, 255, 0.8)";
          context.font = "bold 24px sans-serif";
          context.textAlign = "center";
          context.textBaseline = "middle";

          let pageNum = 1;
          for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
              const x = col * cellWidth + cellWidth / 2;
              const y = row * cellHeight + cellHeight / 2;
              context.fillText(pageNum.toString(), x, y);
              pageNum++;
            }
          }
        }
      } catch (error) {
        console.error("Error rendering PDF:", error);
      } finally {
        setLoading(false);
      }
    };

    renderPDF();
  }, [file, gridConfig]);

  return (
    <Card className="p-6 space-y-4 shadow-card">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold">Preview</h3>
        <p className="text-sm text-muted-foreground">
          {gridConfig
            ? `Split into ${gridConfig.rows * gridConfig.cols} pages`
            : "Select a grid layout to see split preview"}
        </p>
      </div>

      <div className="flex items-center justify-center bg-muted rounded-lg p-4 min-h-[400px]">
        {loading ? (
          <div className="text-muted-foreground">Loading preview...</div>
        ) : (
          <canvas ref={canvasRef} className="max-w-full h-auto shadow-lg" />
        )}
      </div>
    </Card>
  );
};
