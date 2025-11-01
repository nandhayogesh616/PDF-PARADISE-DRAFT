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
  isCombinedPDF?: boolean;
}

export const ProcessingView = ({
  progress,
  isProcessing,
  splitFiles,
  onDownloadZip,
  onDownloadIndividual,
  isCombinedPDF = false,
}: ProcessingViewProps) => {
  return (
    <Card className="p-8 space-y-6 shadow-lg border-gray-200">
      <div className="space-y-2">
        <h3 className="text-xl font-bold text-gray-900">Processing</h3>
        <p className="text-base text-gray-600">
          {isProcessing
            ? "Splitting your PDF..."
            : splitFiles.length > 0
            ? "Ready to download!"
            : "Click 'Split PDF' to begin"}
        </p>
      </div>

      {progress && (
        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 font-medium">
              Page {progress.current} of {progress.total}
            </span>
            <span className="font-bold text-black">{progress.percentage}%</span>
          </div>
          <Progress value={progress.percentage} className="h-3 bg-gray-100" />
        </div>
      )}

      {isProcessing && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-10 h-10 animate-spin text-gray-700" />
        </div>
      )}

      {splitFiles.length > 0 && !isProcessing && (
        <div className="space-y-4">
          <p className="text-base font-semibold text-gray-900">
            {isCombinedPDF 
              ? `Successfully created combined PDF with ${progress?.total || splitFiles.length} pages`
              : `Successfully split into ${splitFiles.length} pages`}
          </p>

          <div className="grid gap-4">
            <Button
              onClick={onDownloadZip}
              size="lg"
              className="w-full shadow-md hover:shadow-lg"
              variant="default"
            >
              <FileArchive className="mr-2" />
              {isCombinedPDF ? 'Download Combined PDF' : 'Download as ZIP'}
            </Button>

            {!isCombinedPDF && (
              <Button
                onClick={onDownloadIndividual}
                size="lg"
                className="w-full shadow-sm hover:shadow-md"
                variant="outline"
              >
                <Download className="mr-2" />
                Download Individual Files
              </Button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
};
