import { useState, useRef } from 'react';
import { FileUpload } from '../components/FileUpload';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { Download, FileText, Scissors } from 'lucide-react';
import { extractPages, downloadExtractedPDF, parsePageRanges, PageRange } from '../lib/pdfExtractor';
import { toast } from 'sonner';
import { pdfjsLib } from '../lib/pdfConfig';

export default function PageExtractor() {
  const [file, setFile] = useState<File | null>(null);
  const [pageRanges, setPageRanges] = useState('');
  const [totalPages, setTotalPages] = useState<number | null>(null);
  const [extractedBlob, setExtractedBlob] = useState<Blob | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setExtractedBlob(null);
    setPageRanges('');
    setPreviewUrls([]);
    
    try {
      // Get total page count
      const arrayBuffer = await selectedFile.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      setTotalPages(pdf.numPages);
      toast.success(`PDF loaded: ${pdf.numPages} pages`);
    } catch (error) {
      console.error('Error loading PDF:', error);
      toast.error('Failed to load PDF');
    }
  };

  const handleExtract = async () => {
    if (!file) {
      toast.error('Please select a PDF file first');
      return;
    }

    if (!pageRanges.trim()) {
      toast.error('Please enter page ranges to extract');
      return;
    }

    if (totalPages === null) {
      toast.error('PDF not loaded properly');
      return;
    }

    setIsExtracting(true);
    setProgress(0);

    try {
      // Parse the page ranges string into PageRange array
      const ranges = parsePageRanges(pageRanges, totalPages);
      
      const blob = await extractPages(file, ranges, (progress) => {
        setProgress(progress.percentage);
      });

      setExtractedBlob(blob);
      toast.success('Pages extracted successfully!');
      
      // Generate previews of extracted pages
      await generatePreviews(blob);
    } catch (error: any) {
      console.error('Error extracting pages:', error);
      toast.error(error.message || 'Failed to extract pages');
    } finally {
      setIsExtracting(false);
    }
  };

  const generatePreviews = async (blob: Blob) => {
    try {
      const arrayBuffer = await blob.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const urls: string[] = [];

      for (let i = 1; i <= Math.min(pdf.numPages, 5); i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 0.5 });
        
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const context = canvas.getContext('2d');
        
        if (context) {
          await page.render({ 
            canvasContext: context, 
            viewport,
            canvas
          }).promise;
          urls.push(canvas.toDataURL());
        }
      }

      setPreviewUrls(urls);
    } catch (error) {
      console.error('Error generating previews:', error);
    }
  };

  const handleDownload = () => {
    if (!extractedBlob) return;
    const filename = file ? file.name.replace('.pdf', '_extracted.pdf') : 'extracted.pdf';
    downloadExtractedPDF(extractedBlob, filename);
    toast.success('Downloaded extracted pages!');
  };

  const handleReset = () => {
    setFile(null);
    setPageRanges('');
    setTotalPages(null);
    setExtractedBlob(null);
    setProgress(0);
    setPreviewUrls([]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Scissors className="w-10 h-10 text-purple-600" />
            <h1 className="text-4xl font-bold text-gray-800">Page Extractor</h1>
          </div>
          <p className="text-gray-600">Extract specific pages from your PDF files</p>
        </div>

        <div className="space-y-6">
          {/* File Upload Section */}
          {!file && (
            <Card className="p-6">
              <FileUpload onFileSelect={handleFileSelect} />
            </Card>
          )}

          {/* Extraction Interface */}
          {file && !extractedBlob && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <FileText className="w-6 h-6 text-purple-600" />
                  <div>
                    <h3 className="font-semibold text-gray-800">{file.name}</h3>
                    {totalPages && (
                      <p className="text-sm text-gray-600">Total pages: {totalPages}</p>
                    )}
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={handleReset}>
                  Change File
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Page Ranges
                  </label>
                  <input
                    type="text"
                    value={pageRanges}
                    onChange={(e) => setPageRanges(e.target.value)}
                    placeholder="e.g., 1-5, 8, 10-12"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    disabled={isExtracting}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Enter page numbers or ranges separated by commas (e.g., 1-5, 8, 10-12)
                  </p>
                </div>

                {isExtracting && (
                  <div className="space-y-2">
                    <Progress value={progress} className="w-full" />
                    <p className="text-sm text-center text-gray-600">
                      Extracting pages... {progress}%
                    </p>
                  </div>
                )}

                <Button
                  onClick={handleExtract}
                  disabled={isExtracting || !pageRanges.trim()}
                  className="w-full bg-purple-600 hover:bg-purple-700"
                >
                  {isExtracting ? 'Extracting...' : 'Extract Pages'}
                </Button>
              </div>
            </Card>
          )}

          {/* Results Section */}
          {extractedBlob && (
            <Card className="p-6">
              <div className="text-center space-y-4">
                <div className="flex items-center justify-center gap-3">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                    <Scissors className="w-8 h-8 text-green-600" />
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">
                    Pages Extracted Successfully!
                  </h3>
                  <p className="text-gray-600">
                    Your extracted pages are ready to download
                  </p>
                </div>

                {/* Preview Section */}
                {previewUrls.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-sm font-medium text-gray-700 mb-3">
                      Preview (first {previewUrls.length} pages)
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                      {previewUrls.map((url, index) => (
                        <div key={index} className="border rounded-lg overflow-hidden shadow-sm">
                          <img
                            src={url}
                            alt={`Page ${index + 1}`}
                            className="w-full h-auto"
                          />
                          <div className="text-xs text-center py-1 bg-gray-50">
                            Page {index + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-3 justify-center pt-4">
                  <Button
                    onClick={handleDownload}
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Extracted PDF
                  </Button>
                  <Button variant="outline" onClick={handleReset}>
                    Extract More Pages
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Instructions */}
        <Card className="p-6 mt-8 bg-blue-50 border-blue-200">
          <h3 className="font-semibold text-gray-800 mb-3">How to use:</h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
            <li>Upload your PDF file</li>
            <li>Enter the page numbers or ranges you want to extract</li>
            <li>Use commas to separate multiple ranges (e.g., 1-5, 8, 10-12)</li>
            <li>Click "Extract Pages" to create a new PDF with only those pages</li>
            <li>Download your extracted PDF</li>
          </ol>
        </Card>
      </div>
    </div>
  );
}
