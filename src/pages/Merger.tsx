import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Merge, FileText, Search, X, MoveUp, MoveDown, Trash2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileUploadMulti } from "@/components/FileUploadMulti";
import { mergePDFs, downloadMergedPDF, MergeProgress } from "@/lib/pdfMerger";
import { Card } from "@/components/ui/card";
import { MergerPreview } from "@/components/MergerPreview";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";

const Merger = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<MergeProgress | null>(null);
  const [mergedBlob, setMergedBlob] = useState<Blob | null>(null);
  const [selectedPreviewIndex, setSelectedPreviewIndex] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesSelect = (selectedFiles: File[]) => {
    setFiles(selectedFiles);
    setMergedBlob(null);
    setProgress(null);
    setSelectedPreviewIndex(0);
    toast.success(`${selectedFiles.length} file(s) uploaded`);
  };

  const handleAddMoreFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = Array.from(event.target.files || []);
    if (newFiles.length > 0) {
      setFiles(prev => [...prev, ...newFiles]);
      toast.success(`${newFiles.length} more file(s) added`);
    }
  };

  const handleAddMoreClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileMove = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === files.length - 1)
    ) return;

    const newFiles = [...files];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    [newFiles[index], newFiles[newIndex]] = [newFiles[newIndex], newFiles[index]];
    setFiles(newFiles);
  };

  const handleFileRemove = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    if (selectedPreviewIndex >= newFiles.length) {
      setSelectedPreviewIndex(Math.max(0, newFiles.length - 1));
    }
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      toast.error("Please upload at least two PDF files to merge.");
      return;
    }

    setIsProcessing(true);
    setProgress({ current: 0, total: files.length, percentage: 0, status: 'Starting...' });

    try {
      const blob = await mergePDFs(files, (p) => setProgress(p));
      setMergedBlob(blob);
      toast.success("PDFs merged successfully!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to merge PDFs. Make sure all files are valid PDFs.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!mergedBlob) return;
    downloadMergedPDF(mergedBlob, 'merged.pdf');
    toast.success('Downloaded merged PDF');
  };

  const handleReset = () => {
    setFiles([]);
    setMergedBlob(null);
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
            </div>
          </div>
        </div>

        <div className="px-6 pb-3 border-l-4 border-black ml-6">
          <div className="flex items-center gap-2 text-sm pl-4">
            <span className="text-gray-400">/</span>
            <Link to="/" className="text-gray-600 hover:text-gray-900 transition-colors">Home</Link>
            <span className="text-gray-400">/</span>
            <span className="text-gray-900 font-medium">PDF Merger</span>
          </div>
        </div>
      </nav>

      <main className="min-h-[calc(100vh-80px)] p-8 bg-white">
        <div className="container mx-auto">
          <div className="max-w-4xl mx-auto space-y-6">
            <Card className="p-6">
              <h2 className="text-2xl font-bold">PDF Merger</h2>
              <p className="text-gray-600">Combine multiple PDF files into a single document. All processing happens in your browser.</p>
            </Card>

            {files.length === 0 ? (
              <FileUploadMulti onFilesSelect={handleFilesSelect} />
            ) : files.length === 1 ? (
              <div className="space-y-6">
                <Card className="p-6 bg-yellow-50 border-yellow-200">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      <svg className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-yellow-900">One file uploaded</h3>
                      <p className="text-yellow-700 mt-1">You need at least 2 PDF files to merge. Please add more files below.</p>
                    </div>
                  </div>
                </Card>

                <Card className="p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-gray-900">Current File</h3>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleReset}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Remove
                      </Button>
                    </div>
                    <div className="p-3 rounded-lg border border-gray-200 bg-gray-50">
                      <div className="flex items-center gap-3">
                        <FileText className="h-8 w-8 text-gray-600" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">
                            {files[0].name}
                          </p>
                          <p className="text-sm text-gray-500">
                            {(files[0].size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>

                <FileUploadMulti onFilesSelect={(newFiles) => {
                  setFiles(prev => [...prev, ...newFiles]);
                  toast.success(`${newFiles.length} more file(s) added`);
                }} />

                {files.length > 0 && (
                  <Card className="p-6">
                    <h3 className="text-lg font-semibold mb-4">Preview</h3>
                    <MergerPreview file={files[0]} />
                  </Card>
                )}
              </div>
            ) : (
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Left Column: File List and Controls */}
                <div className="space-y-4">
                  <Card className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-gray-900">Files to Merge</h3>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleAddMoreClick}
                        className="gap-2"
                      >
                        <Plus className="h-4 w-4" />
                        Add More
                      </Button>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/pdf"
                      multiple
                      onChange={handleAddMoreFiles}
                      className="hidden"
                    />
                    <ScrollArea className="h-[400px] pr-4">
                      <div className="space-y-3">
                        {files.map((file, index) => (
                          <div
                            key={`${file.name}-${index}`}
                            className={`p-3 rounded-lg border transition-all cursor-pointer
                              ${selectedPreviewIndex === index
                                ? 'border-black bg-gray-50'
                                : 'border-gray-200 hover:border-gray-300'
                              }`}
                            onClick={() => setSelectedPreviewIndex(index)}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900 truncate">
                                  {file.name}
                                </p>
                                <p className="text-sm text-gray-500">
                                  {(file.size / 1024 / 1024).toFixed(2)} MB
                                </p>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleFileMove(index, 'up');
                                  }}
                                  disabled={index === 0}
                                  className="h-8 w-8"
                                >
                                  <MoveUp className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleFileMove(index, 'down');
                                  }}
                                  disabled={index === files.length - 1}
                                  className="h-8 w-8"
                                >
                                  <MoveDown className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleFileRemove(index);
                                  }}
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

                  <div className="flex gap-4">
                    <Button
                      onClick={handleMerge}
                      disabled={isProcessing || files.length < 2}
                      variant="accent"
                      className="flex-1"
                    >
                      {isProcessing ? 'Merging...' : 'Merge PDFs'}
                    </Button>
                    <Button onClick={handleReset} variant="ghost">
                      Reset
                    </Button>
                  </div>

                  {progress && (
                    <Card className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{progress.status}</p>
                          <p className="text-sm text-gray-500">{progress.current}/{progress.total}</p>
                        </div>
                        <div className="text-sm font-semibold">{progress.percentage}%</div>
                      </div>
                    </Card>
                  )}

                  {mergedBlob && (
                    <Card className="p-4">
                      <p className="font-medium">Merged PDF ready</p>
                      <div className="mt-4">
                        <Button onClick={handleDownload} variant="accent">
                          Download Merged PDF
                        </Button>
                      </div>
                    </Card>
                  )}
                </div>

                {/* Right Column: PDF Preview */}
                <div>
                  <Card className="p-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">
                          {mergedBlob ? 'Merged PDF Preview' : 'PDF Preview'}
                        </h3>
                        {files.length > 0 && !mergedBlob && (
                          <div className="text-sm text-gray-500">
                            {selectedPreviewIndex + 1} of {files.length}
                          </div>
                        )}
                      </div>
                      
                      {/* Show either the merged PDF or the currently selected file */}
                      {mergedBlob ? (
                        <MergerPreview file={new File([mergedBlob], 'merged.pdf')} />
                      ) : (
                        files.length > 0 && (
                          <MergerPreview file={files[selectedPreviewIndex]} />
                        )
                      )}
                    </div>
                  </Card>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Merger;
