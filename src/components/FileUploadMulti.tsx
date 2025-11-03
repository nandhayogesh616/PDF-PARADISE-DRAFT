import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload } from "lucide-react";
import { Card } from "@/components/ui/card";

interface FileUploadMultiProps {
  onFilesSelect: (files: File[]) => void;
}

export const FileUploadMulti = ({ onFilesSelect }: FileUploadMultiProps) => {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        onFilesSelect(acceptedFiles);
      }
    },
    [onFilesSelect]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
    },
    maxSize: 50 * 1024 * 1024, // 50MB per file
    multiple: true,
  });

  return (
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
          {isDragActive ? (
            <Upload className="w-16 h-16 text-gray-700" />
          ) : (
            <Upload className="w-16 h-16 text-gray-700" />
          )}
        </div>
        <div className="text-center space-y-4">
          <p className="text-2xl font-semibold text-gray-900">
            {isDragActive ? "Drop PDFs here" : "Upload PDF Documents"}
          </p>
          <p className="text-lg text-gray-600">
            Drag & drop or{" "}
            <span className="font-semibold text-black underline">browse files</span>
          </p>
          <p className="text-base text-gray-500">
            Maximum file size per file: 50MB
          </p>
        </div>
      </div>
    </Card>
  );
};
