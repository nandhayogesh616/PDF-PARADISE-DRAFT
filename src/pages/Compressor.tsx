import { useState } from 'react';
import { FileUpload } from '../components/FileUpload';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { Download, FileText, Minimize2 } from 'lucide-react';
import { compressPDF, downloadCompressedPDF, formatFileSize } from '../lib/pdfCompressor';
import { toast } from 'sonner';

export default function Compressor() {
  const [file, setFile] = useState<File | null>(null);
  const [compressedBlob, setCompressedBlob] = useState<Blob | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [originalSize, setOriginalSize] = useState(0);
  const [compressedSize, setCompressedSize] = useState(0);
  const [compressionRatio, setCompressionRatio] = useState(0);
  
  // Compression options
  const [imageQuality, setImageQuality] = useState(70);
  const [removeMetadata, setRemoveMetadata] = useState(true);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setCompressedBlob(null);
    setOriginalSize(selectedFile.size);
    setCompressedSize(0);
    setCompressionRatio(0);
  };

  const handleCompress = async () => {
    if (!file) {
      toast.error('Please select a PDF file first');
      return;
    }

    setIsCompressing(true);
    setProgress(0);

    try {
      const result = await compressPDF(
        file,
        {
          imageQuality: imageQuality / 100,
          removeMetadata,
          removeAnnotations: false,
        },
        (progressInfo) => {
          setProgress(progressInfo.percentage);
        }
      );

      setCompressedBlob(result.blob);
      setCompressedSize(result.compressedSize);
      setCompressionRatio(result.ratio);
      
      if (result.ratio > 0) {
        toast.success(`PDF compressed by ${result.ratio.toFixed(1)}%!`);
      } else {
        toast.info('PDF is already optimized. No size reduction achieved.');
      }
    } catch (error: any) {
      console.error('Error compressing PDF:', error);
      toast.error(error.message || 'Failed to compress PDF');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleDownload = () => {
    if (!compressedBlob) return;
    const filename = file ? file.name.replace('.pdf', '_compressed.pdf') : 'compressed.pdf';
    downloadCompressedPDF(compressedBlob, filename);
    toast.success('Downloaded compressed PDF!');
  };

  const handleReset = () => {
    setFile(null);
    setCompressedBlob(null);
    setProgress(0);
    setOriginalSize(0);
    setCompressedSize(0);
    setCompressionRatio(0);
    setImageQuality(70);
    setRemoveMetadata(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Minimize2 className="w-10 h-10 text-blue-600" />
            <h1 className="text-4xl font-bold text-gray-800">PDF Compressor</h1>
          </div>
          <p className="text-gray-600">Reduce PDF file size without losing quality</p>
        </div>

        <div className="space-y-6">
          {/* File Upload Section */}
          {!file && (
            <Card className="p-6">
              <FileUpload onFileSelect={handleFileSelect} />
            </Card>
          )}

          {/* Compression Interface */}
          {file && !compressedBlob && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <FileText className="w-6 h-6 text-blue-600" />
                  <div>
                    <h3 className="font-semibold text-gray-800">{file.name}</h3>
                    <p className="text-sm text-gray-600">
                      Original size: {formatFileSize(originalSize)}
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={handleReset}>
                  Change File
                </Button>
              </div>

              <div className="space-y-6">
                {/* Compression Settings */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-800">Compression Settings</h4>
                  
                  {/* Image Quality Slider */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Image Quality: {imageQuality}%
                    </label>
                    <input
                      type="range"
                      min="50"
                      max="100"
                      value={imageQuality}
                      onChange={(e) => setImageQuality(Number(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      disabled={isCompressing}
                    />
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>Smaller size</span>
                      <span>Better quality</span>
                    </div>
                  </div>

                  {/* Remove Metadata Checkbox */}
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="removeMetadata"
                      checked={removeMetadata}
                      onChange={(e) => setRemoveMetadata(e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                      disabled={isCompressing}
                    />
                    <label htmlFor="removeMetadata" className="text-sm text-gray-700">
                      Remove metadata (author, title, etc.)
                    </label>
                  </div>
                </div>

                {isCompressing && (
                  <div className="space-y-2">
                    <Progress value={progress} className="w-full" />
                    <p className="text-sm text-center text-gray-600">
                      Compressing PDF... {progress}%
                    </p>
                  </div>
                )}

                <Button
                  onClick={handleCompress}
                  disabled={isCompressing}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {isCompressing ? 'Compressing...' : 'Compress PDF'}
                </Button>
              </div>
            </Card>
          )}

          {/* Results Section */}
          {compressedBlob && (
            <Card className="p-6">
              <div className="text-center space-y-4">
                <div className="flex items-center justify-center gap-3">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                    <Minimize2 className="w-8 h-8 text-green-600" />
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">
                    Compression Complete!
                  </h3>
                  <p className="text-gray-600">
                    Your PDF has been successfully compressed
                  </p>
                </div>

                {/* Size Comparison */}
                <div className="grid grid-cols-3 gap-4 max-w-xl mx-auto pt-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-xs text-gray-600 mb-1">Original Size</p>
                    <p className="text-lg font-semibold text-gray-800">
                      {formatFileSize(originalSize)}
                    </p>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-4">
                    <p className="text-xs text-blue-600 mb-1">Compressed Size</p>
                    <p className="text-lg font-semibold text-blue-800">
                      {formatFileSize(compressedSize)}
                    </p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-xs text-green-600 mb-1">Saved</p>
                    <p className="text-lg font-semibold text-green-800">
                      {compressionRatio >= 0 ? `${compressionRatio.toFixed(1)}%` : 'N/A'}
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 justify-center pt-4">
                  <Button
                    onClick={handleDownload}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Compressed PDF
                  </Button>
                  <Button variant="outline" onClick={handleReset}>
                    Compress Another File
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Instructions */}
        <Card className="p-6 mt-8 bg-yellow-50 border-yellow-200">
          <h3 className="font-semibold text-gray-800 mb-3">How to use:</h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
            <li>Upload your PDF file</li>
            <li>Adjust image quality slider (lower = smaller file size)</li>
            <li>Choose whether to remove metadata</li>
            <li>Click "Compress PDF" to optimize your file</li>
            <li>Download the compressed PDF</li>
          </ol>
          <p className="text-xs text-gray-600 mt-3">
            Note: Compression results vary depending on the original PDF content. PDFs with many images typically compress better.
          </p>
        </Card>
      </div>
    </div>
  );
}
