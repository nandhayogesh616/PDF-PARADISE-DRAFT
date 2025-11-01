import { useState } from "react";
import { Scissors, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileUpload } from "@/components/FileUpload";
import { GridSelector, GridConfig } from "@/components/GridSelector";
import { PDFPreview } from "@/components/PDFPreview";
import { ProcessingView } from "@/components/ProcessingView";
import { CustomCropView, CropSelection } from "@/components/CustomCropView";
import {
  splitPDF,
  downloadAsZip,
  downloadIndividual,
  SplitProgress,
} from "@/lib/pdfSplitter";
import { splitPDFCustom } from "@/lib/customPdfSplitter";
import { toast } from "sonner";

const Index = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [gridConfig, setGridConfig] = useState<GridConfig | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<SplitProgress | null>(null);
  const [splitFiles, setSplitFiles] = useState<Blob[]>([]);
  const [showCustomCrop, setShowCustomCrop] = useState(false);

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setGridConfig(null);
    setSplitFiles([]);
    setProgress(null);
    setShowCustomCrop(false);
    toast.success("PDF uploaded successfully!");
  };

  const handleCustomClick = () => {
    setShowCustomCrop(true);
    setGridConfig(null);
  };

  const handleCropComplete = (selection: CropSelection) => {
    const cols = Math.floor(selection.pageWidth / selection.width);
    const rows = Math.floor(selection.pageHeight / selection.height);
    
    setGridConfig({
      rows,
      cols,
      isCustom: true,
      customSize: selection,
    });
    setShowCustomCrop(false);
    toast.success(`Custom crop applied: ${rows}×${cols} grid`);
  };

  const handleCropCancel = () => {
    setShowCustomCrop(false);
  };

  const handleSplit = async () => {
    if (!selectedFile || !gridConfig) {
      toast.error("Please upload a PDF and select a grid layout");
      return;
    }

    setIsProcessing(true);
    setProgress({ current: 0, total: gridConfig.rows * gridConfig.cols, percentage: 0 });

    try {
      let files: Blob[];
      
      if (gridConfig.isCustom && gridConfig.customSize) {
        // Use custom splitting
        files = await splitPDFCustom(selectedFile, gridConfig.customSize, setProgress);
      } else {
        // Use regular grid splitting
        files = await splitPDF(selectedFile, gridConfig, setProgress);
      }
      
      setSplitFiles(files);
      toast.success(`Successfully split PDF into ${files.length} pages!`);
    } catch (error) {
      console.error("Error splitting PDF:", error);
      toast.error("Failed to split PDF. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadZip = () => {
    if (selectedFile) {
      downloadAsZip(splitFiles, selectedFile.name);
      toast.success("ZIP file downloaded!");
    }
  };

  const handleDownloadIndividual = () => {
    if (selectedFile) {
      downloadIndividual(splitFiles, selectedFile.name);
      toast.success(`Downloading ${splitFiles.length} files...`);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setGridConfig(null);
    setSplitFiles([]);
    setProgress(null);
    setShowCustomCrop(false);
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-primary">
                <Scissors className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">PDF Page Splitter</h1>
                <p className="text-sm text-muted-foreground">
                  Split multi-page layouts into individual PDFs
                </p>
              </div>
            </div>
            {selectedFile && (
              <Button onClick={handleReset} variant="outline">
                Upload New File
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {!selectedFile ? (
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8 space-y-3">
              <h2 className="text-3xl font-bold">
                Split Your PDF Pages with Ease
              </h2>
              <p className="text-lg text-muted-foreground">
                Upload a PDF with multiple sub-pages per page and split them into individual files
              </p>
            </div>
            <FileUpload onFileSelect={handleFileSelect} />

            {/* Features */}
            <div className="mt-12 grid md:grid-cols-3 gap-6">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold">Easy Upload</h3>
                <p className="text-sm text-muted-foreground">
                  Drag & drop or click to upload PDFs up to 50MB
                </p>
              </div>
              <div className="text-center space-y-2">
                <div className="w-12 h-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                  <Scissors className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold">Smart Splitting</h3>
                <p className="text-sm text-muted-foreground">
                  Choose grid layouts from 2 to 9 pages
                </p>
              </div>
              <div className="text-center space-y-2">
                <div className="w-12 h-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold">Flexible Download</h3>
                <p className="text-sm text-muted-foreground">
                  Download as ZIP or individual PDF files
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* File Info */}
            <div className="flex items-center gap-3 p-4 bg-card rounded-lg shadow-soft">
              <FileText className="w-8 h-8 text-primary" />
              <div className="flex-1">
                <p className="font-medium">{selectedFile.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="space-y-6">
                {showCustomCrop ? (
                  <CustomCropView
                    file={selectedFile}
                    onCropComplete={handleCropComplete}
                    onCancel={handleCropCancel}
                  />
                ) : (
                  <>
                    <GridSelector 
                      onSelect={setGridConfig} 
                      onCustomClick={handleCustomClick}
                      selected={gridConfig} 
                    />

                    {gridConfig && !showCustomCrop && (
                      <Button
                        onClick={handleSplit}
                        disabled={isProcessing}
                        size="lg"
                        className="w-full"
                        variant="accent"
                      >
                        <Scissors className="mr-2" />
                        {isProcessing ? "Splitting..." : "Split PDF"}
                      </Button>
                    )}

                    <ProcessingView
                      progress={progress}
                      isProcessing={isProcessing}
                      splitFiles={splitFiles}
                      onDownloadZip={handleDownloadZip}
                      onDownloadIndividual={handleDownloadIndividual}
                    />
                  </>
                )}
              </div>

              {!showCustomCrop && (
                <PDFPreview file={selectedFile} gridConfig={gridConfig} />
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t bg-card/50 backdrop-blur-sm mt-16">
        <div className="container mx-auto px-4 py-6">
          <p className="text-center text-sm text-muted-foreground">
            All processing happens in your browser. Your files never leave your device.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
