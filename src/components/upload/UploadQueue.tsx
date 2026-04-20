import React from 'react';
import { X, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { ProgressBar } from './ProgressBar';
import { formatFileSize } from '@/lib/crypto';

export interface UploadItem {
  id: string;
  file: File;
  hash: string;
  progress: number; // 0-100
  status: 'pending' | 'hashing' | 'uploading' | 'complete' | 'error' | 'duplicate';
  error?: string;
}

interface UploadQueueProps {
  items: UploadItem[];
  onRemove: (id: string) => void;
}

export function UploadQueue({ items, onRemove }: UploadQueueProps) {
  if (items.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-navy-700">
          Upload Queue ({items.length} file{items.length > 1 ? 's' : ''})
        </h4>
      </div>

      <div className="space-y-1.5">
        {items.map((item) => (
          <div
            key={item.id}
            className={`
              flex items-center gap-3 rounded-lg border px-4 py-3
              transition-all duration-200
              ${
                item.status === 'error'
                  ? 'border-red-200 bg-red-50'
                  : item.status === 'duplicate'
                  ? 'border-amber-200 bg-amber-50'
                  : item.status === 'complete'
                  ? 'border-emerald-200 bg-emerald-50'
                  : 'border-navy-100 bg-white'
              }
            `}
          >
            {/* Status icon */}
            <div className="flex-shrink-0">
              {item.status === 'pending' && (
                <div className="h-5 w-5 rounded-full border-2 border-navy-200" />
              )}
              {item.status === 'hashing' && (
                <Loader2 className="h-5 w-5 animate-spin text-navy-400" />
              )}
              {item.status === 'uploading' && (
                <Loader2 className="h-5 w-5 animate-spin text-teal-500" />
              )}
              {item.status === 'complete' && (
                <CheckCircle className="h-5 w-5 text-emerald-500" />
              )}
              {(item.status === 'error' || item.status === 'duplicate') && (
                <AlertCircle className="h-5 w-5 text-red-500" />
              )}
            </div>

            {/* File info */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-medium text-navy-800">
                  {item.file.name}
                </p>
                <span className="flex-shrink-0 text-xs text-navy-400">
                  {formatFileSize(item.file.size)}
                </span>
              </div>

              {/* Progress bar */}
              {(item.status === 'uploading' || item.status === 'hashing') && (
                <div className="mt-1.5">
                  <ProgressBar
                    value={item.progress}
                    size="sm"
                    color={item.status === 'hashing' ? 'navy' : 'teal'}
                  />
                </div>
              )}

              {/* Status text */}
              {item.status === 'hashing' && (
                <p className="mt-0.5 text-xs text-navy-400">Computing hash...</p>
              )}
              {item.status === 'uploading' && (
                <p className="mt-0.5 text-xs text-navy-400">
                  Uploading... {item.progress}%
                </p>
              )}
              {item.status === 'complete' && (
                <p className="mt-0.5 text-xs text-emerald-600">Uploaded successfully</p>
              )}
              {item.status === 'duplicate' && (
                <p className="mt-0.5 text-xs text-amber-600">
                  Duplicate detected — this file already exists in the project
                </p>
              )}
              {item.status === 'error' && (
                <p className="mt-0.5 text-xs text-red-600">{item.error}</p>
              )}
            </div>

            {/* Remove button */}
            {(item.status === 'pending' ||
              item.status === 'error' ||
              item.status === 'duplicate' ||
              item.status === 'complete') && (
              <button
                onClick={() => onRemove(item.id)}
                className="flex-shrink-0 rounded p-1 text-navy-300 transition-colors hover:bg-navy-100 hover:text-navy-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
