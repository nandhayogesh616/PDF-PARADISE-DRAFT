import { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Crop, RotateCcw } from "lucide-react";
import { toast } from "sonner";

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export interface CropSelection {
  x: number;
  y: number;
  width: number;
  height: number;
  pageWidth: number;
  pageHeight: number;
}

interface CustomCropViewProps {
  file: File;
  onCropComplete: (selection: CropSelection) => void;
  onCancel: () => void;
}

export const CustomCropView = ({ file, onCropComplete, onCancel }: CustomCropViewProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [currentSelection, setCurrentSelection] = useState<CropSelection | null>(null);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(1.5);

  useEffect(() => {
    renderPDF();
  }, [file]);

  const renderPDF = async () => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const page = await pdf.getPage(1);

      const canvas = canvasRef.current;
      if (!canvas) return;

      const viewport = page.getViewport({ scale });
      const context = canvas.getContext("2d");
      if (!context) return;

      canvas.width = viewport.width;
      canvas.height = viewport.height;

      setPageSize({ width: viewport.width, height: viewport.height });

      await page.render({
        canvasContext: context,
        viewport: viewport,
      } as any).promise;
    } catch (error) {
      console.error("Error rendering PDF:", error);
      toast.error("Failed to load PDF");
    }
  };

  const getCanvasCoordinates = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getCanvasCoordinates(e);
    setStartPos(pos);
    setIsDrawing(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const currentPos = getCanvasCoordinates(e);
    const width = currentPos.x - startPos.x;
    const height = currentPos.y - startPos.y;

    // Redraw PDF
    renderPDF();

    // Draw selection rectangle
    const context = canvas.getContext("2d");
    if (!context) return;

    context.strokeStyle = "rgba(255, 87, 51, 0.8)";
    context.lineWidth = 3;
    context.fillStyle = "rgba(255, 87, 51, 0.1)";
    context.fillRect(startPos.x, startPos.y, width, height);
    context.strokeRect(startPos.x, startPos.y, width, height);

    // Draw dimensions
    context.fillStyle = "rgba(255, 87, 51, 0.9)";
    context.font = "bold 16px sans-serif";
    context.fillText(
      `${Math.abs(Math.round(width))} × ${Math.abs(Math.round(height))}`,
      startPos.x + width / 2 - 40,
      startPos.y + height / 2
    );
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    setIsDrawing(false);

    const currentPos = getCanvasCoordinates(e);
    const width = Math.abs(currentPos.x - startPos.x);
    const height = Math.abs(currentPos.y - startPos.y);

    if (width < 10 || height < 10) {
      toast.error("Selection too small. Please draw a larger area.");
      renderPDF();
      return;
    }

    const selection: CropSelection = {
      x: Math.min(startPos.x, currentPos.x),
      y: Math.min(startPos.y, currentPos.y),
      width,
      height,
      pageWidth: pageSize.width,
      pageHeight: pageSize.height,
    };

    setCurrentSelection(selection);

    // Calculate how many times this size fits in the page
    const cols = Math.floor(pageSize.width / width);
    const rows = Math.floor(pageSize.height / height);
    const totalPages = cols * rows;

    toast.success(`This will create ${totalPages} pages (${rows}×${cols} grid)`);

    // Draw grid preview
    drawGridPreview(selection, rows, cols);
  };

  const drawGridPreview = (selection: CropSelection, rows: number, cols: number) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    renderPDF().then(() => {
      // Draw all grid cells
      context.strokeStyle = "rgba(0, 123, 255, 0.6)";
      context.lineWidth = 2;
      context.fillStyle = "rgba(0, 123, 255, 0.8)";
      context.font = "bold 20px sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";

      let pageNum = 1;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * selection.width;
          const y = row * selection.height;

          // Draw rectangle
          context.strokeRect(x, y, selection.width, selection.height);

          // Draw page number
          context.fillText(
            pageNum.toString(),
            x + selection.width / 2,
            y + selection.height / 2
          );
          pageNum++;
        }
      }

      // Highlight the original selection
      context.strokeStyle = "rgba(255, 87, 51, 0.9)";
      context.lineWidth = 3;
      context.strokeRect(selection.x, selection.y, selection.width, selection.height);
    });
  };

  const handleReset = () => {
    setCurrentSelection(null);
    renderPDF();
  };

  const handleConfirm = () => {
    if (!currentSelection) {
      toast.error("Please select an area first");
      return;
    }
    onCropComplete(currentSelection);
  };

  return (
    <Card className="p-6 space-y-4 shadow-card">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold">Custom Crop Selection</h3>
        <p className="text-sm text-muted-foreground">
          Click and drag to select the size for one page. The tool will automatically calculate how many pages fit.
        </p>
      </div>

      <div className="flex items-center justify-center bg-muted rounded-lg p-4 min-h-[500px] overflow-auto">
        <canvas
          ref={canvasRef}
          className="max-w-full h-auto shadow-lg cursor-crosshair"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        />
      </div>

      <div className="flex gap-3">
        <Button
          onClick={handleReset}
          variant="outline"
          disabled={!currentSelection}
          className="flex-1"
        >
          <RotateCcw className="mr-2 w-4 h-4" />
          Reset Selection
        </Button>
        <Button onClick={onCancel} variant="outline" className="flex-1">
          Cancel
        </Button>
        <Button
          onClick={handleConfirm}
          variant="accent"
          disabled={!currentSelection}
          className="flex-1"
        >
          <Crop className="mr-2 w-4 h-4" />
          Apply Crop
        </Button>
      </div>
    </Card>
  );
};
