import { useEffect, useRef, useState } from "react";
import { pdfjsLib } from "@/lib/pdfConfig";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Crop, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";

export interface CropSelection {
  x: number;
  y: number;
  width: number;
  height: number;
  pageWidth: number;
  pageHeight: number;
  individualBoxes?: Array<{x: number, y: number, width: number, height: number}>;
}

interface CustomCropViewProps {
  file: File;
  onCropComplete: (selection: CropSelection) => void;
  onCancel: () => void;
}

export const CustomCropView = ({ file, onCropComplete, onCancel }: CustomCropViewProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [currentSelection, setCurrentSelection] = useState<CropSelection | null>(null);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const [loading, setLoading] = useState(true);
  const pdfPageRef = useRef<any>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [selectionMode, setSelectionMode] = useState<'drag' | 'input'>('drag');
  const [manualWidth, setManualWidth] = useState('');
  const [manualHeight, setManualHeight] = useState('');
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [showCrosshair, setShowCrosshair] = useState(false);
  const [manualAdjustMode, setManualAdjustMode] = useState(false);
  const [selectedBoxIndex, setSelectedBoxIndex] = useState<number | null>(null);
  const [individualBoxes, setIndividualBoxes] = useState<Array<{x: number, y: number, width: number, height: number}>>([]);
  const [isDraggingBox, setIsDraggingBox] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    // Small delay to ensure canvas is mounted in DOM
    const timer = setTimeout(() => {
      renderPDF();
    }, 100);
    
    return () => {
      clearTimeout(timer);
      // Cleanup animation frame on unmount
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [file, zoom]); // Re-render when zoom changes

  const renderPDF = async () => {
    console.log("🔄 Starting PDF render...");
    setLoading(true);
    try {
      console.log("📄 Reading file:", file.name, file.size, "bytes");
      const arrayBuffer = await file.arrayBuffer();
      console.log("✅ File read successfully, loading PDF document...");
      
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      console.log("✅ PDF document loaded, getting first page...");
      
      const page = await pdf.getPage(1);
      pdfPageRef.current = page;
      console.log("✅ Page loaded");

      const canvas = canvasRef.current;
      if (!canvas) {
        console.error("❌ Canvas element not found!");
        toast.error("Canvas not found. Please try again.");
        setLoading(false);
        return;
      }
      console.log("✅ Canvas element found");

      // Calculate scale to fit in container - MAXIMIZE the display
      const originalViewport = page.getViewport({ scale: 1 });
      
      // Use almost entire viewport for maximum visibility
      const containerWidth = window.innerWidth - 80; // Just 40px margin each side
      const containerHeight = window.innerHeight - 200; // Space for header and controls
      
      // Scale to fit container while maintaining aspect ratio
      const scaleX = containerWidth / originalViewport.width;
      const scaleY = containerHeight / originalViewport.height;
      const baseScale = Math.min(scaleX, scaleY, 4); // Max scale of 4 for excellent quality
      const scale = baseScale * zoom;
      
      console.log("📐 Calculated scale:", scale, "Zoom:", zoom, "Original size:", originalViewport.width, "x", originalViewport.height);
      
      const viewport = page.getViewport({ scale });
      const context = canvas.getContext("2d");
      if (!context) {
        console.error("❌ Canvas context not found!");
        toast.error("Failed to get canvas context.");
        setLoading(false);
        return;
      }

      console.log("🎨 Setting canvas dimensions:", viewport.width, "x", viewport.height);
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      
      // Clear canvas before rendering
      context.clearRect(0, 0, canvas.width, canvas.height);

      // Set overlay canvas size
      const overlayCanvas = overlayCanvasRef.current;
      if (overlayCanvas) {
        overlayCanvas.width = viewport.width;
        overlayCanvas.height = viewport.height;
        console.log("✅ Overlay canvas sized");
      }

      setPageSize({ width: viewport.width, height: viewport.height });

      console.log("🖼️ Rendering PDF to canvas...");
      await page.render({
        canvasContext: context,
        viewport: viewport,
      } as any).promise;

      console.log("✅ PDF rendered successfully!");
      setLoading(false);
      toast.success("PDF loaded! Click and drag to select an area.");
    } catch (error: any) {
      console.error("❌ Error rendering PDF:", error);
      console.error("Error details:", {
        message: error.message,
        name: error.name,
        stack: error.stack
      });
      toast.error(`Failed to load PDF: ${error.message || 'Unknown error'}`);
      setLoading(false);
    }
  };

  const getCanvasCoordinates = (e: React.MouseEvent<HTMLCanvasElement | HTMLDivElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Clamp coordinates to canvas bounds
    const clampedX = Math.max(0, Math.min(x, canvas.width));
    const clampedY = Math.max(0, Math.min(y, canvas.height));

    return { x: clampedX, y: clampedY };
  };

  const redrawManualBoxes = () => {
    if (!currentSelection) return;
    const overlayCanvas = overlayCanvasRef.current;
    const context = overlayCanvas?.getContext("2d");
    if (!overlayCanvas || !context) return;

    context.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    
    individualBoxes.forEach((box, index) => {
      const isSelected = selectedBoxIndex === index;
      drawSingleBox(context, box.x, box.y, box.width, box.height, index + 1, isSelected);
    });
  };

  const drawSingleBox = (
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    pageNum: number,
    isSelected: boolean
  ) => {
    // Draw rectangle
    context.strokeStyle = isSelected ? "rgba(239, 68, 68, 0.9)" : "rgba(59, 130, 246, 0.9)";
    context.lineWidth = isSelected ? 4 : 3;
    context.setLineDash([12, 6]);
    context.strokeRect(x, y, width, height);
    context.setLineDash([]);

    // Semi-transparent fill
    context.fillStyle = isSelected ? "rgba(239, 68, 68, 0.15)" : "rgba(59, 130, 246, 0.08)";
    context.fillRect(x, y, width, height);

    // Draw corner handles if selected or in manual mode
    if (isSelected || manualAdjustMode) {
      const handleSize = 10;
      context.fillStyle = isSelected ? "rgba(239, 68, 68, 1)" : "rgba(59, 130, 246, 0.8)";
      [[x, y], [x + width, y], [x, y + height], [x + width, y + height]].forEach(([hx, hy]) => {
        context.fillRect(hx - handleSize/2, hy - handleSize/2, handleSize, handleSize);
      });
    }

    // Draw page number
    const text = pageNum.toString();
    context.font = "bold 28px sans-serif";
    const textMetrics = context.measureText(text);
    const textHeight = 32;
    const padding = 12;
    
    context.fillStyle = isSelected ? "rgba(239, 68, 68, 0.95)" : "rgba(59, 130, 246, 0.95)";
    context.beginPath();
    context.roundRect(
      x + width / 2 - textMetrics.width / 2 - padding,
      y + height / 2 - textHeight / 2 - padding,
      textMetrics.width + padding * 2,
      textHeight + padding * 2,
      8
    );
    context.fill();
    
    context.fillStyle = "white";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, x + width / 2, y + height / 2);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement | HTMLDivElement>) => {
    const pos = getCanvasCoordinates(e);

    // If in manual adjust mode, check if clicking on a box
    if (manualAdjustMode && individualBoxes.length > 0) {
      const clickedBoxIndex = individualBoxes.findIndex(box => 
        pos.x >= box.x && pos.x <= box.x + box.width &&
        pos.y >= box.y && pos.y <= box.y + box.height
      );

      if (clickedBoxIndex !== -1) {
        setSelectedBoxIndex(clickedBoxIndex);
        setIsDraggingBox(true);
        const box = individualBoxes[clickedBoxIndex];
        setDragOffset({ x: pos.x - box.x, y: pos.y - box.y });
        redrawManualBoxes();
        return;
      }
    }

    // Regular drag selection
    if (!manualAdjustMode) {
      setStartPos(pos);
      setIsDrawing(true);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement | HTMLDivElement>) => {
    const currentPos = getCanvasCoordinates(e);
    setMousePos(currentPos);

    // Handle box dragging in manual adjust mode
    if (isDraggingBox && selectedBoxIndex !== null) {
      const newX = currentPos.x - dragOffset.x;
      const newY = currentPos.y - dragOffset.y;
      
      const updatedBoxes = [...individualBoxes];
      updatedBoxes[selectedBoxIndex] = {
        ...updatedBoxes[selectedBoxIndex],
        x: Math.max(0, Math.min(newX, pageSize.width - updatedBoxes[selectedBoxIndex].width)),
        y: Math.max(0, Math.min(newY, pageSize.height - updatedBoxes[selectedBoxIndex].height))
      };
      setIndividualBoxes(updatedBoxes);
      redrawManualBoxes();
      return;
    }

    if (!isDrawing) return;

    // Cancel previous animation frame to avoid stacking
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    // Use requestAnimationFrame for smooth rendering
    animationFrameRef.current = requestAnimationFrame(() => {
      const overlayCanvas = overlayCanvasRef.current;
      if (!overlayCanvas) return;

      const currentPos = getCanvasCoordinates(e);
      const width = currentPos.x - startPos.x;
      const height = currentPos.y - startPos.y;

      // Clear overlay canvas
      const context = overlayCanvas.getContext("2d");
      if (!context) return;

      context.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

      // Draw selection rectangle
      context.strokeStyle = "rgba(59, 130, 246, 0.9)";
      context.lineWidth = 3;
      context.setLineDash([10, 5]);
      context.fillStyle = "rgba(59, 130, 246, 0.15)";
      context.fillRect(startPos.x, startPos.y, width, height);
      context.strokeRect(startPos.x, startPos.y, width, height);
      context.setLineDash([]);

      // Draw corner handles for better visibility
      const handleSize = 12;
      context.fillStyle = "rgba(59, 130, 246, 0.9)";
      [[startPos.x, startPos.y], [startPos.x + width, startPos.y], 
       [startPos.x, startPos.y + height], [startPos.x + width, startPos.y + height]].forEach(([hx, hy]) => {
        context.fillRect(hx - handleSize/2, hy - handleSize/2, handleSize, handleSize);
      });

      // Draw crosshair lines from corners for precision
      context.strokeStyle = "rgba(59, 130, 246, 0.3)";
      context.lineWidth = 1;
      context.setLineDash([5, 5]);
      // Vertical lines
      context.beginPath();
      context.moveTo(startPos.x, 0);
      context.lineTo(startPos.x, overlayCanvas.height);
      context.stroke();
      context.beginPath();
      context.moveTo(startPos.x + width, 0);
      context.lineTo(startPos.x + width, overlayCanvas.height);
      context.stroke();
      // Horizontal lines
      context.beginPath();
      context.moveTo(0, startPos.y);
      context.lineTo(overlayCanvas.width, startPos.y);
      context.stroke();
      context.beginPath();
      context.moveTo(0, startPos.y + height);
      context.lineTo(overlayCanvas.width, startPos.y + height);
      context.stroke();
      context.setLineDash([]);

      // Draw dimensions with better styling
      context.fillStyle = "white";
      context.strokeStyle = "rgba(59, 130, 246, 1)";
      context.lineWidth = 5;
      context.font = "bold 16px sans-serif";
      const text = `${Math.abs(Math.round(width))} × ${Math.abs(Math.round(height))} px`;
      const textWidth = context.measureText(text).width;
      const textX = startPos.x + width / 2 - textWidth / 2;
      const textY = startPos.y + height / 2 + 6;
      context.strokeText(text, textX, textY);
      context.fillText(text, textX, textY);
      
      // Draw start position coordinates
      context.font = "bold 14px sans-serif";
      const posText = `Start: (${Math.round(startPos.x)}, ${Math.round(startPos.y)})`;
      context.strokeStyle = "rgba(59, 130, 246, 1)";
      context.lineWidth = 4;
      context.strokeText(posText, startPos.x + 5, startPos.y - 10);
      context.fillStyle = "white";
      context.fillText(posText, startPos.x + 5, startPos.y - 10);
    });
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement | HTMLDivElement>) => {
    if (isDraggingBox) {
      setIsDraggingBox(false);
      toast.success(`Box ${(selectedBoxIndex ?? 0) + 1} repositioned`);
      return;
    }

    if (!isDrawing) return;
    setIsDrawing(false);

    // Cancel any pending animation frame
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    const currentPos = getCanvasCoordinates(e);
    const width = Math.abs(currentPos.x - startPos.x);
    const height = Math.abs(currentPos.y - startPos.y);

    if (width < 10 || height < 10) {
      toast.error("Selection too small. Please draw a larger area or use manual input.");
      const overlayCanvas = overlayCanvasRef.current;
      const context = overlayCanvas?.getContext("2d");
      if (overlayCanvas && context) {
        context.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
      }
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
    setManualWidth(Math.round(width).toString());
    setManualHeight(Math.round(height).toString());

    // Calculate how many times this size fits starting from the selection position
    const remainingWidth = pageSize.width - selection.x;
    const remainingHeight = pageSize.height - selection.y;
    const cols = Math.floor(remainingWidth / width);
    const rows = Math.floor(remainingHeight / height);
    const totalPages = cols * rows;

    // Create individual boxes array for manual adjustment
    const boxes: Array<{x: number, y: number, width: number, height: number}> = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const boxX = selection.x + (col * width);
        const boxY = selection.y + (row * height);
        boxes.push({ x: boxX, y: boxY, width, height });
      }
    }
    setIndividualBoxes(boxes);

    toast.success(`This will create ${totalPages} pages (${rows} rows × ${cols} columns) starting from your selection. Click "Manual Adjust" to fine-tune each box.`);

    // Draw grid preview
    drawGridPreview(selection, rows, cols);
  };

  const handleManualSelection = () => {
    const width = parseFloat(manualWidth);
    const height = parseFloat(manualHeight);

    if (isNaN(width) || isNaN(height) || width <= 0 || height <= 0) {
      toast.error("Please enter valid dimensions");
      return;
    }

    if (width > pageSize.width || height > pageSize.height) {
      toast.error("Dimensions exceed page size");
      return;
    }

    // Start from top-left for manual input
    const selection: CropSelection = {
      x: 0,
      y: 0,
      width,
      height,
      pageWidth: pageSize.width,
      pageHeight: pageSize.height,
    };

    setCurrentSelection(selection);

    const cols = Math.floor(pageSize.width / width);
    const rows = Math.floor(pageSize.height / height);
    const totalPages = cols * rows;

    toast.success(`This will create ${totalPages} pages (${rows} rows × ${cols} columns) from top-left`);
    drawGridPreview(selection, rows, cols);
  };

  const drawGridPreview = (selection: CropSelection, rows: number, cols: number) => {
    const overlayCanvas = overlayCanvasRef.current;
    const context = overlayCanvas?.getContext("2d");
    if (!overlayCanvas || !context) return;

    // Clear overlay
    context.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

    // Use individual boxes if in manual adjust mode, otherwise use grid
    const boxesToDraw = manualAdjustMode && individualBoxes.length > 0 
      ? individualBoxes 
      : [];

    if (boxesToDraw.length === 0) {
      // Draw regular grid
      let pageNum = 1;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = selection.x + (col * selection.width);
          const y = selection.y + (row * selection.height);

          if (x + selection.width <= pageSize.width && y + selection.height <= pageSize.height) {
            drawSingleBox(context, x, y, selection.width, selection.height, pageNum, false);
            pageNum++;
          }
        }
      }

      // Highlight the original selection
      context.strokeStyle = "rgba(239, 68, 68, 1)";
      context.lineWidth = 4;
      context.setLineDash([8, 4]);
      context.strokeRect(selection.x, selection.y, selection.width, selection.height);
      context.setLineDash([]);
      
      context.fillStyle = "rgba(239, 68, 68, 0.95)";
      context.font = "bold 16px sans-serif";
      const labelText = "TEMPLATE";
      const labelMetrics = context.measureText(labelText);
      context.fillRect(selection.x + 5, selection.y + 5, labelMetrics.width + 16, 30);
      context.fillStyle = "white";
      context.fillText(labelText, selection.x + 13, selection.y + 22);
    } else {
      // Draw individual boxes (manual adjust mode)
      boxesToDraw.forEach((box, index) => {
        const isSelected = selectedBoxIndex === index;
        drawSingleBox(context, box.x, box.y, box.width, box.height, index + 1, isSelected);
      });
    }
  };

  const handleReset = () => {
    setCurrentSelection(null);
    setIndividualBoxes([]);
    setManualAdjustMode(false);
    setSelectedBoxIndex(null);
    const overlayCanvas = overlayCanvasRef.current;
    const context = overlayCanvas?.getContext("2d");
    if (overlayCanvas && context) {
      context.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    }
  };

  const handleManualAdjust = () => {
    if (individualBoxes.length === 0) {
      toast.error("Please create a selection first");
      return;
    }
    setManualAdjustMode(!manualAdjustMode);
    toast.success(manualAdjustMode ? "Manual adjust disabled" : "Manual adjust enabled! Click boxes to select, drag to reposition. Use arrow keys for fine-tuning.");
    redrawManualBoxes();
  };

  // Keyboard controls for fine adjustment
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!manualAdjustMode || selectedBoxIndex === null) return;
      
      const moveAmount = e.shiftKey ? 10 : 1; // Shift for faster movement
      const updatedBoxes = [...individualBoxes];
      const box = updatedBoxes[selectedBoxIndex];

      switch (e.key) {
        case 'ArrowLeft':
          box.x = Math.max(0, box.x - moveAmount);
          e.preventDefault();
          break;
        case 'ArrowRight':
          box.x = Math.min(pageSize.width - box.width, box.x + moveAmount);
          e.preventDefault();
          break;
        case 'ArrowUp':
          box.y = Math.max(0, box.y - moveAmount);
          e.preventDefault();
          break;
        case 'ArrowDown':
          box.y = Math.min(pageSize.height - box.height, box.y + moveAmount);
          e.preventDefault();
          break;
        default:
          return;
      }

      setIndividualBoxes(updatedBoxes);
      redrawManualBoxes();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [manualAdjustMode, selectedBoxIndex, individualBoxes, pageSize]);

  const handleConfirm = () => {
    if (!currentSelection) {
      toast.error("Please select an area first");
      return;
    }

    // If in manual adjust mode, use individual boxes
    if (manualAdjustMode && individualBoxes.length > 0) {
      // Pass individual boxes as a modified selection
      const modifiedSelection: CropSelection & { individualBoxes?: typeof individualBoxes } = {
        ...currentSelection,
        individualBoxes: individualBoxes
      };
      onCropComplete(modifiedSelection as CropSelection);
    } else {
      onCropComplete(currentSelection);
    }
  };

  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col">
      {/* Header Bar */}
      <div className="flex-shrink-0 bg-white border-b border-gray-200 shadow-sm">
        <div className="flex items-center justify-between p-6">
          <div className="flex-1">
            <h3 className="text-2xl font-bold text-gray-900">Custom Crop Selection</h3>
            <p className="text-base text-gray-600 mt-2">
              <span className="font-semibold text-black">Pro Tip:</span> Select ONE page precisely (like the blue dotted area). 
              The grid will repeat from that position across the entire PDF.
            </p>
          </div>
          
          {/* Controls */}
          <div className="flex items-center gap-4">
            {/* Zoom Controls */}
            <div className="flex items-center gap-3 px-4 py-2 bg-gray-100 rounded-full">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
                disabled={zoom <= 0.5}
                className="rounded-full"
              >
                <span className="text-lg">−</span>
              </Button>
              <span className="text-sm font-bold min-w-[60px] text-center text-gray-900">
                {Math.round(zoom * 100)}%
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setZoom(Math.min(3, zoom + 0.25))}
                disabled={zoom >= 3}
                className="rounded-full"
              >
                <span className="text-lg">+</span>
              </Button>
            </div>

            {/* Selection Mode Toggle */}
            <div className="flex gap-2 p-1 bg-gray-100 rounded-full">
              <Button
                size="sm"
                variant={selectionMode === 'drag' ? 'default' : 'ghost'}
                onClick={() => setSelectionMode('drag')}
                className="text-sm rounded-full"
                disabled={manualAdjustMode}
              >
                Drag Select
              </Button>
              <Button
                size="sm"
                variant={selectionMode === 'input' ? 'default' : 'ghost'}
                onClick={() => setSelectionMode('input')}
                className="text-sm rounded-full"
                disabled={manualAdjustMode}
              >
                Manual Input
              </Button>
            </div>

            {/* Manual Adjust Toggle */}
            {currentSelection && (
              <Button
                size="sm"
                variant={manualAdjustMode ? 'default' : 'outline'}
                onClick={handleManualAdjust}
                className={manualAdjustMode ? 'bg-orange-600 hover:bg-orange-700' : ''}
              >
                {manualAdjustMode ? '🔧 Adjusting...' : '🔧 Manual Adjust'}
              </Button>
            )}

            <Button onClick={onCancel} variant="outline">
              Cancel
            </Button>
          </div>
        </div>

        {/* Manual Input Panel */}
        {selectionMode === 'input' && (
          <div className="px-4 pb-4 flex items-end gap-3">
            <div className="flex-1 max-w-xs">
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Width (pixels)
              </label>
              <input
                type="number"
                value={manualWidth}
                onChange={(e) => setManualWidth(e.target.value)}
                placeholder={`Max: ${Math.round(pageSize.width)}`}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="flex-1 max-w-xs">
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Height (pixels)
              </label>
              <input
                type="number"
                value={manualHeight}
                onChange={(e) => setManualHeight(e.target.value)}
                placeholder={`Max: ${Math.round(pageSize.height)}`}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <Button onClick={handleManualSelection} className="px-6">
              Apply Size
            </Button>
            {pageSize.width > 0 && (
              <p className="text-xs text-muted-foreground">
                Page size: {Math.round(pageSize.width)} × {Math.round(pageSize.height)} px
              </p>
            )}
          </div>
        )}
      </div>

      {/* PDF Viewer - Full Screen */}
      <div className="flex-1 relative bg-gray-900 overflow-auto">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900 z-10">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              <p className="text-lg font-semibold text-white">Loading PDF...</p>
              <p className="text-sm text-gray-400">Preparing full-screen view</p>
            </div>
          </div>
        )}

        {/* Manual Adjust Help */}
        {!loading && manualAdjustMode && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-20 bg-orange-600 text-white px-6 py-3 rounded-lg shadow-2xl border-2 border-orange-400">
            <p className="text-sm font-semibold flex items-center gap-2">
              <span className="text-2xl">🎯</span>
              {selectedBoxIndex !== null 
                ? `Box ${selectedBoxIndex + 1} selected • Drag to move • Arrow keys for fine-tuning (Shift=10px)` 
                : 'Click any blue box to select • Drag to reposition • Use arrow keys for precision'}
            </p>
          </div>
        )}
        
        <ScrollArea className="h-full w-full">
          <div className="flex items-center justify-center p-8 min-h-full">
            <div className="relative inline-block shadow-2xl" style={{ backgroundColor: "white" }}>
              <canvas
                ref={canvasRef}
                className="block"
                style={{ 
                  visibility: loading ? "hidden" : "visible",
                  backgroundColor: "white",
                  display: "block",
                  maxWidth: "100%",
                  height: "auto",
                }}
              />
              <canvas
                ref={overlayCanvasRef}
                className="absolute top-0 left-0 block pointer-events-none"
                style={{
                  visibility: loading ? "hidden" : "visible",
                }}
              />
              <div
                className="absolute top-0 left-0"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onMouseEnter={() => setShowCrosshair(true)}
                onMouseOut={() => setShowCrosshair(false)}
                style={{ 
                  cursor: loading ? "default" : (manualAdjustMode ? "move" : (selectionMode === 'drag' ? "crosshair" : "default")),
                  width: pageSize.width || 0,
                  height: pageSize.height || 0,
                  visibility: loading ? "hidden" : "visible",
                }}
              />
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* Bottom Action Bar */}
      {currentSelection && (
        <div className="flex-shrink-0 bg-black border-t border-gray-800 shadow-2xl">
          <div className="flex items-center justify-between px-8 py-6">
            <div className="flex items-center gap-5">
              <div className="flex-shrink-0 w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-md">
                <svg className="w-8 h-8 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div className="text-white">
                <p className="font-bold text-xl">
                  {manualAdjustMode ? '🔧 Manual Adjustment Mode' : '✓ Selection Complete!'}
                </p>
                <p className="text-base text-gray-300 mt-1">
                  {manualAdjustMode 
                    ? `${individualBoxes.length} boxes • Click to select • Drag to move • Arrow keys to fine-tune`
                    : `Size: ${Math.round(currentSelection.width)} × ${Math.round(currentSelection.height)} px • Grid pattern ready`}
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <Button
                onClick={handleReset}
                variant="outline"
                size="lg"
                className="bg-transparent hover:bg-gray-900 text-white border-2 border-gray-600 hover:border-gray-500 rounded-full px-6"
              >
                <RotateCcw className="mr-2 w-5 h-5" />
                Reset
              </Button>
              <Button
                onClick={handleConfirm}
                size="lg"
                className="bg-white text-black hover:bg-gray-100 font-bold px-8 rounded-full shadow-lg"
              >
                <Crop className="mr-2 w-5 h-5" />
                Apply Crop & Split
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
