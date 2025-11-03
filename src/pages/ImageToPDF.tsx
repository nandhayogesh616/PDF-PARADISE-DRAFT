import { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { FileImage, FileText, Search, Trash2, Download, MoveUp, MoveDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useDropzone } from "react-dropzone";
import {
  loadImageAsDataUrl,
  convertImagesToPDF,
  downloadPDF,
  ImageFile,
  ConversionProgress,
  ImageToPDFOptions,
} from "@/lib/imagesToPdf";

const ImageToPDF = () => {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<ConversionProgress | null>(null);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pageSize, setPageSize] = useState<'fit' | 'a4' | 'letter'>('fit');
  const [margin, setMargin] = useState(20);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    try {
      const imageFiles = await Promise.all(
        acceptedFiles.map(file => loadImageAsDataUrl(file))
      );
      setImages(prev => [...prev, ...imageFiles]);
      toast.success(`${acceptedFiles.length} image(s) added`);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load some images");
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/webp': ['.webp'],
      'image/gif': ['.gif'],
      'image/bmp': ['.bmp'],
    },
    multiple: true,
  });

  const handleMoveImage = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === images.length - 1)
    ) return;

    const newImages = [...images];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    [newImages[index], newImages[newIndex]] = [newImages[newIndex], newImages[index]];
    setImages(newImages);
  };

  const handleRemoveImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    toast.success("Image removed");
  };

  const handleConvert = async () => {
    if (images.length === 0) {
      toast.error("Please add at least one image");
      return;
    }

    setIsProcessing(true);
    setProgress({ current: 0, total: images.length, percentage: 0, status: 'Starting...' });

    try {
      const options: ImageToPDFOptions = {
        pageSize,
        margin,
        quality: 0.95,
      };

      const blob = await convertImagesToPDF(images, options, setProgress);
      setPdfBlob(blob);
      toast.success("PDF created successfully!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to create PDF");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!pdfBlob) return;
    downloadPDF(pdfBlob, 'images.pdf');
    toast.success("PDF downloaded");
  };

  const handleReset = () => {
    setImages([]);
    setPdfBlob(null);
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
              {images.length > 0 && (
                <Button onClick={handleReset} variant="ghost" className="text-gray-900 hover:bg-gray-50">
                  Reset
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
            <span className="text-gray-900 font-medium">Image to PDF</span>
          </div>
        </div>
      </nav>

      <main className="min-h-[calc(100vh-80px)]">
        {images.length === 0 ? (
          <>
            <section className="bg-black text-white py-24 relative overflow-hidden">
              <div className="container mx-auto px-6">
                <div className="max-w-4xl mx-auto text-center space-y-8">
                  <div className="inline-block px-4 py-2 rounded-full bg-gray-900 border border-gray-800 text-sm text-gray-300 mb-4">
                    Easy Image Conversion
                  </div>
                  <h2 className="text-6xl md:text-7xl font-light text-white leading-tight">
                    Convert Images to<br />
                    <span className="font-normal">PDF</span>
                  </h2>
                  <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
                    Combine multiple images into a single PDF document. Perfect for creating portfolios, presentations, or documents.
                  </p>
                </div>
              </div>
            </section>

            <section className="bg-white py-20">
              <div className="container mx-auto px-6">
                <div className="max-w-4xl mx-auto">
                  <Card
                    {...getRootProps()}
                    className={`
                      relative overflow-hidden border-3 border-dashed cursor-pointer
                      transition-all duration-300 rounded-3xl bg-white shadow-lg
                      ${isDragActive ? "border-black bg-gray-50 scale-[0.98]" : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"}
                    `}
                  >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center justify-center p-20 space-y-8">
                      <div
                        className={`
                        p-7 rounded-2xl bg-gray-100 transition-all duration-300
                        ${isDragActive ? "scale-110 bg-gray-200" : "scale-100"}
                      `}
                      >
                        <FileImage className="w-16 h-16 text-gray-700" />
                      </div>
                      <div className="text-center space-y-4">
                        <p className="text-2xl font-semibold text-gray-900">
                          {isDragActive ? "Drop images here" : "Upload Images"}
                        </p>
                        <p className="text-lg text-gray-600">
                          Drag & drop or{" "}
                          <span className="font-semibold text-black underline">browse files</span>
                        </p>
                        <p className="text-base text-gray-500">
                          Supports PNG, JPG, WEBP, GIF, BMP
                        </p>
                      </div>
                    </div>
                  </Card>

                  <div className="mt-20 grid md:grid-cols-3 gap-8">
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-black flex items-center justify-center">
                        <FileImage className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="font-bold text-xl text-gray-900">Multiple Formats</h3>
                      <p className="text-base text-gray-600 leading-relaxed">
                        Support for PNG, JPG, WEBP, GIF, and BMP images
                      </p>
                    </div>
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-black flex items-center justify-center">
                        <FileText className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="font-bold text-xl text-gray-900">Custom Layout</h3>
                      <p className="text-base text-gray-600 leading-relaxed">
                        Choose page size and margins to fit your needs
                      </p>
                    </div>
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-black flex items-center justify-center">
                        <Download className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="font-bold text-xl text-gray-900">Drag to Reorder</h3>
                      <p className="text-base text-gray-600 leading-relaxed">
                        Easily rearrange images before creating PDF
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
              <div className="max-w-6xl mx-auto">
                <div className="grid lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-6">
                    <Card className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-bold">Images ({images.length})</h3>
                        <div {...getRootProps()}>
                          <input {...getInputProps()} />
                          <Button variant="outline" size="sm" className="gap-2">
                            <Plus className="h-4 w-4" />
                            Add More
                          </Button>
                        </div>
                      </div>

                      <ScrollArea className="h-[500px] pr-4">
                        <div className="space-y-3">
                          {images.map((image, index) => (
                            <div
                              key={`${image.file.name}-${index}`}
                              className="p-3 rounded-lg border border-gray-200 hover:border-gray-300 transition-all"
                            >
                              <div className="flex items-center gap-3">
                                <img
                                  src={image.dataUrl}
                                  alt={image.file.name}
                                  className="w-16 h-16 object-cover rounded"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-gray-900 truncate">
                                    {image.file.name}
                                  </p>
                                  <p className="text-sm text-gray-500">
                                    {image.width} × {image.height} • {(image.file.size / 1024).toFixed(1)} KB
                                  </p>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleMoveImage(index, 'up')}
                                    disabled={index === 0}
                                    className="h-8 w-8"
                                  >
                                    <MoveUp className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleMoveImage(index, 'down')}
                                    disabled={index === images.length - 1}
                                    className="h-8 w-8"
                                  >
                                    <MoveDown className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleRemoveImage(index)}
                                    className="h-8 w-8 text-red-600 hover:text-red-700"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </Card>
                  </div>

                  <div className="space-y-6">
                    <Card className="p-6">
                      <h3 className="text-xl font-bold mb-4">PDF Settings</h3>
                      
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Page Size
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            <Button
                              variant={pageSize === 'fit' ? 'default' : 'outline'}
                              onClick={() => setPageSize('fit')}
                              size="sm"
                            >
                              Fit
                            </Button>
                            <Button
                              variant={pageSize === 'a4' ? 'default' : 'outline'}
                              onClick={() => setPageSize('a4')}
                              size="sm"
                            >
                              A4
                            </Button>
                            <Button
                              variant={pageSize === 'letter' ? 'default' : 'outline'}
                              onClick={() => setPageSize('letter')}
                              size="sm"
                            >
                              Letter
                            </Button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Margin: {margin}px
                          </label>
                          <input
                            type="range"
                            min="0"
                            max="50"
                            value={margin}
                            onChange={(e) => setMargin(Number(e.target.value))}
                            className="w-full"
                          />
                        </div>

                        <Button
                          onClick={handleConvert}
                          disabled={isProcessing || images.length === 0}
                          variant="accent"
                          className="w-full"
                        >
                          {isProcessing ? 'Creating PDF...' : 'Create PDF'}
                        </Button>

                        {pdfBlob && (
                          <Button
                            onClick={handleDownload}
                            variant="secondary"
                            className="w-full"
                          >
                            <Download className="mr-2 h-4 w-4" />
                            Download PDF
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

                    {pdfBlob && (
                      <Card className="p-4 bg-green-50 border-green-200">
                        <p className="font-medium text-green-900">✓ PDF Created Successfully!</p>
                        <p className="text-sm text-green-700 mt-1">
                          {images.length} image(s) combined into PDF
                        </p>
                      </Card>
                    )}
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

export default ImageToPDF;
