import React, { useRef, useState, useCallback } from 'react';
import { Upload, FileText } from 'lucide-react';
import { getFileExtension, extensionToFileType } from '@/lib/crypto';

interface DropZoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
}

const ACCEPTED_EXTENSIONS = ['pdf', 'docx', 'xlsx', 'csv', 'txt'];
const MAX_SIZE = 50 * 1024 * 1024; // 50 MB

export function DropZone({ onFilesSelected, disabled = false }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const validateAndFilter = useCallback(
    (rawFiles: FileList | File[]): File[] => {
      const files = Array.from(rawFiles);
      const valid: File[] = [];

      for (const file of files) {
        const ext = getFileExtension(file.name);
        if (!extensionToFileType(ext)) {
          continue; // skip unsupported
        }
        if (file.size > MAX_SIZE) {
          continue; // skip oversized
        }
        valid.push(file);
      }

      return valid;
    },
    []
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (disabled) return;

      const files = validateAndFilter(e.dataTransfer.files);
      if (files.length > 0) onFilesSelected(files);
    },
    [disabled, onFilesSelected, validateAndFilter]
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (!disabled) setIsDragging(true);
    },
    [disabled]
  );

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleClick = useCallback(() => {
    if (!disabled) inputRef.current?.click();
  }, [disabled]);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        const files = validateAndFilter(e.target.files);
        if (files.length > 0) onFilesSelected(files);
      }
      // Reset so same file can be re-selected
      e.target.value = '';
    },
    [onFilesSelected, validateAndFilter]
  );

  return (
    <div
      onClick={handleClick}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={`
        relative flex cursor-pointer flex-col items-center justify-center
        rounded-xl border-2 border-dashed px-6 py-10
        transition-all duration-200
        ${
          disabled
            ? 'border-navy-200 bg-navy-50 cursor-not-allowed opacity-50'
            : isDragging
            ? 'border-teal-400 bg-teal-50/50 scale-[1.01]'
            : 'border-navy-200 bg-white hover:border-teal-400 hover:bg-teal-50/30'
        }
      `}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.docx,.xlsx,.csv,.txt"
        className="hidden"
        onChange={handleInputChange}
        disabled={disabled}
      />

      <div
        className={`
          mb-3 flex h-12 w-12 items-center justify-center rounded-xl
          ${isDragging ? 'bg-teal-100 text-teal-600' : 'bg-navy-100 text-navy-400'}
          transition-colors duration-200
        `}
      >
        {isDragging ? (
          <FileText className="h-6 w-6" />
        ) : (
          <Upload className="h-6 w-6" />
        )}
      </div>

      <p className="text-sm font-medium text-navy-700">
        {isDragging ? 'Drop files here' : 'Drag & drop files here'}
      </p>
      <p className="mt-1 text-xs text-navy-400">
        or click to browse
      </p>
      <p className="mt-2 text-[11px] text-navy-300">
        PDF, DOCX, XLSX, CSV, TXT — max 50 MB per file
      </p>
    </div>
  );
}
