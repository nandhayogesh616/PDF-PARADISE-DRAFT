import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, File } from "lucide-react";
import { Card } from "@/components/ui/card";

interface FileUploadProps {
  onFileSelect: (file: File) => void;
}

export const FileUpload = ({ onFileSelect }: FileUploadProps) => {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        onFileSelect(acceptedFiles[0]);
      }
    },
    [onFileSelect]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
    },
    maxSize: 50 * 1024 * 1024, // 50MB
    multiple: false,
  });

  return (
    <Card
      {...getRootProps()}
      className={`
        relative overflow-hidden border-2 border-dashed cursor-pointer
        transition-smooth hover:border-primary hover:shadow-card
        ${isDragActive ? "border-primary bg-primary/5 scale-[1.02]" : "border-border"}
      `}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <div
          className={`
          p-6 rounded-full bg-gradient-primary transition-smooth
          ${isDragActive ? "scale-110" : "scale-100"}
        `}
        >
          {isDragActive ? (
            <File className="w-12 h-12 text-white" />
          ) : (
            <Upload className="w-12 h-12 text-white" />
          )}
        </div>
        <div className="text-center space-y-2">
          <p className="text-lg font-semibold">
            {isDragActive ? "Drop your PDF here" : "Upload PDF to Split"}
          </p>
          <p className="text-sm text-muted-foreground">
            Drag and drop or click to browse
          </p>
          <p className="text-xs text-muted-foreground">
            Maximum file size: 50MB
          </p>
        </div>
      </div>
    </Card>
  );
};
