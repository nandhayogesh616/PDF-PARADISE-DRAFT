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
        // Use custom splitting - combine into ONE PDF
        files = await splitPDFCustom(selectedFile, gridConfig.customSize, setProgress, true);
      } else {
        // Use regular grid splitting
        files = await splitPDF(selectedFile, gridConfig, setProgress);
      }
      
      setSplitFiles(files);
      
      if (gridConfig.isCustom && files.length === 1) {
        toast.success(`Successfully created combined PDF with all cropped pages!`);
      } else {
        toast.success(`Successfully split PDF into ${files.length} pages!`);
      }
    } catch (error) {
      console.error("Error splitting PDF:", error);
      toast.error("Failed to split PDF. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadZip = () => {
    if (selectedFile) {
      // If it's a single combined PDF, download it directly
      if (splitFiles.length === 1 && gridConfig?.isCustom) {
        const blob = splitFiles[0];
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = selectedFile.name.replace('.pdf', '_combined.pdf');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success("Combined PDF downloaded!");
      } else {
        downloadAsZip(splitFiles, selectedFile.name);
        toast.success("ZIP file downloaded!");
      }
    }
  };

  const handleDownloadIndividual = () => {
    if (selectedFile) {
      // If it's a single combined PDF, download it directly
      if (splitFiles.length === 1 && gridConfig?.isCustom) {
        handleDownloadZip();
      } else {
        downloadIndividual(splitFiles, selectedFile.name);
        toast.success(`Downloading ${splitFiles.length} files...`);
      }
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
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="bg-black border-b border-gray-800 sticky top-0 z-10">
        <div className="container mx-auto px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-white">
                <Scissors className="w-6 h-6 text-black" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">PDF Page Splitter</h1>
                <p className="text-sm text-gray-400">
                  Split multi-page layouts into individual PDFs
                </p>
              </div>
            </div>
            {selectedFile && (
              <Button 
                onClick={handleReset} 
                variant="outline"
                className="rounded-full px-6 border-gray-700 bg-transparent text-white hover:bg-gray-900"
              >
                Upload New File
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="min-h-[calc(100vh-80px)]">
        {!selectedFile ? (
          <>
            {/* Hero Section - Dark */}
            <section className="bg-black text-white py-24 relative overflow-hidden">
              <div className="container mx-auto px-6">
                <div className="max-w-4xl mx-auto text-center space-y-8">
                  <div className="inline-block px-4 py-2 rounded-full bg-gray-900 border border-gray-800 text-sm text-gray-300 mb-4">
                    Built for Efficiency
                  </div>
                  <h2 className="text-6xl md:text-7xl font-light text-white leading-tight">
                    Wormhole of<br />
                    <span className="font-normal">PDF Splitting</span>
                  </h2>
                  <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
                    Upload a PDF with multiple sub-pages per page and split them into individual files — without touching a single technical line.
                  </p>
                  
                  {/* Decorative element */}
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-96 h-96 opacity-20">
                    <div className="absolute inset-0 border border-gray-800 rounded-full"></div>
                    <div className="absolute inset-4 border border-gray-800 rounded-full"></div>
                    <div className="absolute inset-8 border border-gray-800 rounded-full"></div>
                    <div className="absolute inset-12 border border-gray-800 rounded-full"></div>
                  </div>
                </div>
              </div>
            </section>

            {/* Upload Section - Light */}
            <section className="bg-white py-20">
              <div className="container mx-auto px-6">
                <div className="max-w-4xl mx-auto">
                  <FileUpload onFileSelect={handleFileSelect} />

                  {/* Features */}
                  <div className="mt-20 grid md:grid-cols-3 gap-8">
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-black flex items-center justify-center">
                        <FileText className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="font-bold text-xl text-gray-900">Easy Upload</h3>
                      <p className="text-base text-gray-600 leading-relaxed">
                        Drag & drop or click to upload PDFs up to 50MB
                      </p>
                    </div>
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-black flex items-center justify-center">
                        <Scissors className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="font-bold text-xl text-gray-900">Smart Splitting</h3>
                      <p className="text-base text-gray-600 leading-relaxed">
                        Choose grid layouts from 2 to 9 pages or custom crop
                      </p>
                    </div>
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-black flex items-center justify-center">
                        <FileText className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="font-bold text-xl text-gray-900">Flexible Download</h3>
                      <p className="text-base text-gray-600 leading-relaxed">
                        Download as single PDF or individual files
                      </p>
                    </div>
                  </div>

                  {/* Privacy Notice */}
                  <div className="mt-16 text-center">
                    <p className="text-sm text-gray-500">
                      All processing happens in your browser. Your files never leave your device.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        ) : (
          <div className="bg-white min-h-screen">
            <div className="container mx-auto px-6 py-12">
              <div className="space-y-8">
                {/* File Info */}
                <div className="flex items-center gap-4 p-6 bg-white border border-gray-200 rounded-2xl shadow-md">
                  <div className="p-3 rounded-xl bg-gray-100">
                    <FileText className="w-8 h-8 text-gray-700" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-lg text-gray-900">{selectedFile.name}</p>
                    <p className="text-base text-gray-600">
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
                          isCombinedPDF={gridConfig?.isCustom && splitFiles.length === 1}
                        />
                      </>
                    )}
                  </div>

                  {!showCustomCrop && (
                    <PDFPreview file={selectedFile} gridConfig={gridConfig} />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200">
        <div className="container mx-auto px-6 py-8">
          <p className="text-center text-sm text-gray-500">
            All processing happens in your browser. Your files never leave your device.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
