import { useState } from "react";
import { Link } from "react-router-dom";
import { Image, FileText, Search, Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileUpload } from "@/components/FileUpload";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  convertPDFToImages,
  downloadImage,
  downloadAllImages,
  ConvertedImage,
  ImageFormat,
  ConversionProgress,
} from "@/lib/pdfToImages";

const PDFToImages = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<ConversionProgress | null>(null);
  const [convertedImages, setConvertedImages] = useState<ConvertedImage[]>([]);
  const [format, setFormat] = useState<ImageFormat>('png');
  const [quality, setQuality] = useState(95);
  const [scale, setScale] = useState(2);

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setConvertedImages([]);
    setProgress(null);
    toast.success("PDF uploaded successfully!");
  };

  const handleConvert = async () => {
    if (!selectedFile) {
      toast.error("Please upload a PDF file first.");
      return;
    }

    setIsProcessing(true);
    setProgress({ current: 0, total: 0, percentage: 0, status: 'Starting...' });

    try {
      const images = await convertPDFToImages(
        selectedFile,
        {
          format,
          quality: quality / 100,
          scale,
        },
        setProgress
      );
      
      setConvertedImages(images);
      toast.success(`Successfully converted ${images.length} page(s) to ${format.toUpperCase()}`);
    } catch (error) {
      console.error(error);
      toast.error("Failed to convert PDF. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadSingle = (image: ConvertedImage) => {
    const filename = `${selectedFile?.name.replace('.pdf', '')}_page_${image.pageNumber}.${format}`;
    downloadImage(image.blob, filename);
    toast.success(`Downloaded page ${image.pageNumber}`);
  };

  const handleDownloadAll = async () => {
    if (!selectedFile || convertedImages.length === 0) return;
    
    try {
      const baseFilename = selectedFile.name.replace('.pdf', '');
      await downloadAllImages(convertedImages, baseFilename, format);
      toast.success('All images downloaded as ZIP');
    } catch (error) {
      console.error(error);
      toast.error('Failed to download images');
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setConvertedImages([]);
    setProgress(null);
  };

  return (
    <div className="min-h-screen bg-black">
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <div className="w-9 h-9 bg-black rounded-md flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">PDF Paradise</span>
            </Link>

            <div className="flex items-center gap-4">
              <button className="p-2 hover:bg-gray-50 rounded-md transition-colors">
                <Search className="w-5 h-5 text-gray-600" />
              </button>
              {selectedFile && (
                <Button onClick={handleReset} variant="ghost" className="text-gray-900 hover:bg-gray-50">
                  Upload New File
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 pb-3 border-l-4 border-black ml-6">
          <div className="flex items-center gap-2 text-sm pl-4">
            <span className="text-gray-400">/</span>
            <Link to="/" className="text-gray-600 hover:text-gray-900 transition-colors">Home</Link>
            <span className="text-gray-400">/</span>
            <span className="text-gray-900 font-medium">PDF to Images</span>
          </div>
        </div>
      </nav>

      <main className="min-h-[calc(100vh-80px)]">
        {!selectedFile ? (
          <>
            <section className="bg-black text-white py-24 relative overflow-hidden">
              <div className="container mx-auto px-6">
                <div className="max-w-4xl mx-auto text-center space-y-8">
                  <div className="inline-block px-4 py-2 rounded-full bg-gray-900 border border-gray-800 text-sm text-gray-300 mb-4">
                    High Quality Conversion
                  </div>
                  <h2 className="text-6xl md:text-7xl font-light text-white leading-tight">
                    Convert PDF to<br />
                    <span className="font-normal">Images</span>
                  </h2>
                  <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
                    Convert each page of your PDF into high-quality PNG or JPEG images. Perfect for sharing, editing, or archiving.
                  </p>
                </div>
              </div>
            </section>

            <section className="bg-white py-20">
              <div className="container mx-auto px-6">
                <div className="max-w-4xl mx-auto">
                  <FileUpload onFileSelect={handleFileSelect} />

                  <div className="mt-20 grid md:grid-cols-3 gap-8">
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-black flex items-center justify-center">
                        <Image className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="font-bold text-xl text-gray-900">Multiple Formats</h3>
                      <p className="text-base text-gray-600 leading-relaxed">
                        Export as PNG or JPEG with adjustable quality settings
                      </p>
                    </div>
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-black flex items-center justify-center">
                        <FileText className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="font-bold text-xl text-gray-900">High Resolution</h3>
                      <p className="text-base text-gray-600 leading-relaxed">
                        Customize output resolution for perfect quality
                      </p>
                    </div>
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-black flex items-center justify-center">
                        <Download className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="font-bold text-xl text-gray-900">Batch Download</h3>
                      <p className="text-base text-gray-600 leading-relaxed">
                        Download all images at once as a ZIP file
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        ) : (
          <div className="bg-white min-h-screen">
            <div className="container mx-auto px-6 py-12">
              <div className="max-w-6xl mx-auto space-y-8">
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

                <div className="grid lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-1 space-y-6">
                    <Card className="p-6">
                      <h3 className="text-xl font-bold mb-4">Conversion Settings</h3>
                      
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Output Format
                          </label>
                          <div className="flex gap-2">
                            <Button
                              variant={format === 'png' ? 'default' : 'outline'}
                              onClick={() => setFormat('png')}
                              className="flex-1"
                            >
                              PNG
                            </Button>
                            <Button
                              variant={format === 'jpeg' ? 'default' : 'outline'}
                              onClick={() => setFormat('jpeg')}
                              className="flex-1"
                            >
                              JPEG
                            </Button>
                          </div>
                        </div>

                        {format === 'jpeg' && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Quality: {quality}%
                            </label>
                            <input
                              type="range"
                              min="50"
                              max="100"
                              value={quality}
                              onChange={(e) => setQuality(Number(e.target.value))}
                              className="w-full"
                            />
                          </div>
                        )}

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Resolution Scale: {scale}x
                          </label>
                          <input
                            type="range"
                            min="1"
                            max="4"
                            step="0.5"
                            value={scale}
                            onChange={(e) => setScale(Number(e.target.value))}
                            className="w-full"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Higher values = better quality but larger files
                          </p>
                        </div>

                        <Button
                          onClick={handleConvert}
                          disabled={isProcessing}
                          variant="accent"
                          className="w-full"
                        >
                          {isProcessing ? 'Converting...' : 'Convert to Images'}
                        </Button>

                        {convertedImages.length > 0 && (
                          <Button
                            onClick={handleDownloadAll}
                            variant="secondary"
                            className="w-full"
                          >
                            <Download className="mr-2 h-4 w-4" />
                            Download All as ZIP
                          </Button>
                        )}
                      </div>
                    </Card>

                    {progress && (
                      <Card className="p-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="font-medium text-sm">{progress.status}</p>
                            <p className="text-sm font-semibold">{progress.percentage}%</p>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-black h-2 rounded-full transition-all"
                              style={{ width: `${progress.percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      </Card>
                    )}
                  </div>

                  <div className="lg:col-span-2">
                    <Card className="p-6">
                      <h3 className="text-xl font-bold mb-4">
                        {convertedImages.length > 0 ? `Converted Images (${convertedImages.length})` : 'Preview'}
                      </h3>
                      
                      {convertedImages.length === 0 ? (
                        <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                          <p className="text-gray-500">
                            Convert the PDF to see images here
                          </p>
                        </div>
                      ) : (
                        <ScrollArea className="h-[600px] pr-4">
                          <div className="grid grid-cols-2 gap-4">
                            {convertedImages.map((image) => (
                              <div
                                key={image.pageNumber}
                                className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
                              >
                                <img
                                  src={image.dataUrl}
                                  alt={`Page ${image.pageNumber}`}
                                  className="w-full h-auto"
                                />
                                <div className="p-3 bg-gray-50 flex items-center justify-between">
                                  <div>
                                    <p className="font-medium text-sm">Page {image.pageNumber}</p>
                                    <p className="text-xs text-gray-500">
                                      {image.width} × {image.height}
                                    </p>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDownloadSingle(image)}
                                  >
                                    <Download className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      )}
                    </Card>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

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

export default PDFToImages;
