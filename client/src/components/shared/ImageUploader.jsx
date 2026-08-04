import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { X, Upload, Image } from 'lucide-react';

const ImageUploader = ({ files, setFiles, maxFiles = 5, disabled = false }) => {
  const onDrop = useCallback((acceptedFiles) => {
    const newFiles = acceptedFiles.slice(0, maxFiles - files.length).map(file =>
      Object.assign(file, { preview: URL.createObjectURL(file) })
    );
    setFiles(prev => [...prev, ...newFiles].slice(0, maxFiles));
  }, [files, maxFiles, setFiles]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp'] },
    maxFiles,
    disabled,
  });

  const removeFile = (idx) => {
    setFiles(prev => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[idx].preview);
      updated.splice(idx, 1);
      return updated;
    });
  };

  return (
    <div className="space-y-3">
      {/* Drop Zone */}
      <div
        {...getRootProps()}
        className={`relative border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300
          ${isDragActive ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 scale-[1.01]' : 'border-slate-300 dark:border-gray-700 hover:border-primary-400 hover:bg-slate-50 dark:hover:bg-gray-800/50'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-3">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${isDragActive ? 'bg-primary-100 dark:bg-primary-900/40' : 'bg-slate-100 dark:bg-gray-800'}`}>
            <Upload className={`w-6 h-6 ${isDragActive ? 'text-primary-600' : 'text-slate-400'}`} />
          </div>
          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              {isDragActive ? 'Drop images here...' : 'Drag & drop images, or click to browse'}
            </p>
            <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">
              Supports JPG, PNG, WebP • Max 5MB each • {files.length}/{maxFiles} uploaded
            </p>
          </div>
        </div>
      </div>

      {/* Preview grid */}
      {files.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {files.map((file, idx) => (
            <div key={idx} className="relative group rounded-xl overflow-hidden border-2 border-slate-200 dark:border-gray-700 aspect-square">
              <img src={file.preview} alt={file.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); removeFile(idx); }}
                  className="w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[10px] px-1 py-0.5 truncate">
                {file.name}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageUploader;
