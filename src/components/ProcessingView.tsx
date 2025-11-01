import { useState } from "react";
import { Download, FileArchive, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SplitProgress } from "@/lib/pdfSplitter";

interface ProcessingViewProps {
  progress: SplitProgress | null;
  isProcessing: boolean;
  splitFiles: Blob[];
  onDownloadZip: () => void;
  onDownloadIndividual: () => void;
}

export const ProcessingView = ({
  progress,
  isProcessing,
  splitFiles,
  onDownloadZip,
  onDownloadIndividual,
}: ProcessingViewProps) => {
  return (
    <Card className="p-6 space-y-6 shadow-card">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold">Processing</h3>
        <p className="text-sm text-muted-foreground">
          {isProcessing
            ? "Splitting your PDF..."
            : splitFiles.length > 0
            ? "Ready to download!"
            : "Click 'Split PDF' to begin"}
        </p>
      </div>

      {progress && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              Page {progress.current} of {progress.total}
            </span>
            <span className="font-medium">{progress.percentage}%</span>
          </div>
          <Progress value={progress.percentage} className="h-2" />
        </div>
      )}

      {isProcessing && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      )}

      {splitFiles.length > 0 && !isProcessing && (
        <div className="space-y-3">
          <p className="text-sm font-medium">
            Successfully split into {splitFiles.length} pages
          </p>

          <div className="grid gap-3">
            <Button
              onClick={onDownloadZip}
              size="lg"
              className="w-full"
              variant="default"
            >
              <FileArchive className="mr-2" />
              Download as ZIP
            </Button>

            <Button
              onClick={onDownloadIndividual}
              size="lg"
              className="w-full"
              variant="outline"
            >
              <Download className="mr-2" />
              Download Individual Files
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};
