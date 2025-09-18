
import React, { useRef } from 'react';
import { UploadCloudIcon, XIcon } from './Icon';

interface ImageUploaderProps {
  id: string;
  title: string;
  onImageUpload: (file: File) => void;
  preview?: string;
  previews?: string[];
  onRemove: (indexOrAll: number | 'all') => void;
  multiple?: boolean;
  disabled?: boolean;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({
  id,
  title,
  onImageUpload,
  preview,
  previews = [],
  onRemove,
  multiple = false,
  disabled = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      onImageUpload(event.target.files[0]);
      event.target.value = ''; // Reset input to allow re-uploading the same file
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  const displayPreviews = multiple ? previews : (preview ? [preview] : []);
  const showUploader = multiple ? previews.length === 0 : !preview;

  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">{title}</label>
      <div className={`bg-gray-900 rounded-lg p-2 border border-gray-700 ${disabled ? 'opacity-50' : ''}`}>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {displayPreviews.map((p, index) => (
            <div key={index} className="relative group aspect-square">
              <img src={p} alt={`Preview ${index}`} className="w-full h-full object-cover rounded-md" />
              <button
                onClick={() => onRemove(multiple ? index : 'all')}
                className="absolute top-1 right-1 bg-black bg-opacity-60 rounded-full p-0.5 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label="Remove image"
              >
                <XIcon className="w-4 h-4" />
              </button>
            </div>
          ))}
          {(showUploader || multiple) && !disabled && (
            <div
              onClick={handleClick}
              className="flex flex-col items-center justify-center text-center p-4 border-2 border-dashed border-gray-600 rounded-md cursor-pointer hover:bg-gray-800 hover:border-purple-500 transition-colors aspect-square"
            >
              <input
                id={id}
                ref={inputRef}
                type="file"
                accept="image/png, image/jpeg, image/webp"
                className="hidden"
                onChange={handleFileChange}
                disabled={disabled}
              />
              <UploadCloudIcon className="w-8 h-8 text-gray-500 mb-2" />
              <span className="text-sm text-gray-400">Click to upload</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImageUploader;
