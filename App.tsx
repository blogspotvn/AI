import React, { useState, useMemo } from 'react';
import { ImageFile, AdGenerationResult } from './types';
import { MAX_PRODUCT_IMAGES } from './constants';
import { generateAdContent } from './services/geminiService';
import ImageUploader from './components/ImageUploader';
import { Spinner } from './components/Spinner';
import { CameraIcon, CheckIcon, CopyIcon, DownloadIcon, SparklesIcon, XCircleIcon } from './components/Icon';

const App: React.FC = () => {
  const [characterImage, setCharacterImage] = useState<ImageFile | null>(null);
  const [productImages, setProductImages] = useState<ImageFile[]>([]);
  const [generatedResults, setGeneratedResults] = useState<AdGenerationResult[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCharacterUpload = (file: File) => {
    setCharacterImage({ file, preview: URL.createObjectURL(file) });
  };

  const handleProductUpload = (file: File) => {
    if (productImages.length < MAX_PRODUCT_IMAGES) {
      setProductImages(prev => [...prev, { file, preview: URL.createObjectURL(file) }]);
    }
  };

  const removeProductImage = (index: number) => {
    setProductImages(prev => prev.filter((_, i) => i !== index));
  };
  
  const handleGenerate = async () => {
    if (!characterImage || productImages.length === 0) {
      setError('Please upload a character image and at least one product image.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedResults([]);

    try {
        setLoadingMessage('Analyzing images and creating concepts...');
        const { results } = await generateAdContent(characterImage.file, productImages.map(p => p.file), (msg) => setLoadingMessage(msg));
        setGeneratedResults(results);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text).then(() => {
        setCopiedIndex(index);
        setTimeout(() => {
            setCopiedIndex(null);
        }, 2000); // Reset after 2 seconds
    }).catch(err => {
        console.error('Failed to copy text: ', err);
    });
  };

  const handleDownload = (imageUrl: string, index: number) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `ad-image-${index + 1}.jpeg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const isGenerateDisabled = useMemo(() => {
      return !characterImage || productImages.length === 0 || isLoading;
  }, [characterImage, productImages, isLoading]);

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans">
      <main className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
            <div className="inline-flex items-center gap-3 mb-2">
                <SparklesIcon className="w-10 h-10 text-purple-400" />
                <h1 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-purple-400 to-pink-500 text-transparent bg-clip-text">
                    AI Ad Creator Studio
                </h1>
            </div>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
                Turn your assets into a stunning ad campaign. Upload a character and products to generate professional images and a video script in seconds.
            </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Input Section */}
            <div className="lg:col-span-4 space-y-8">
                <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700 shadow-lg">
                    <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                        <CameraIcon className="w-6 h-6 text-purple-400" />
                        1. Upload Assets
                    </h2>
                    <div className="space-y-6">
                        <ImageUploader
                            id="character-uploader"
                            title="Character Image"
                            onImageUpload={handleCharacterUpload}
                            preview={characterImage?.preview}
                            onRemove={() => setCharacterImage(null)}
                        />
                        <ImageUploader
                            id="product-uploader"
                            title={`Product Images (${productImages.length}/${MAX_PRODUCT_IMAGES})`}
                            onImageUpload={handleProductUpload}
                            previews={productImages.map(p => p.preview)}
                            onRemove={removeProductImage}
                            multiple
                            disabled={productImages.length >= MAX_PRODUCT_IMAGES}
                        />
                    </div>
                </div>

                <button
                    onClick={handleGenerate}
                    disabled={isGenerateDisabled}
                    className="w-full flex items-center justify-center gap-3 text-lg font-bold py-4 px-6 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-purple-500 focus:ring-opacity-50"
                >
                    {isLoading ? <Spinner /> : <SparklesIcon className="w-6 h-6" />}
                    {isLoading ? 'Generating...' : 'Generate Campaign'}
                </button>
                {error && <div className="bg-red-900 border border-red-700 text-red-300 px-4 py-3 rounded-lg mt-4 flex items-center gap-3">
                    <XCircleIcon className="w-5 h-5"/>
                    <span>{error}</span>
                </div>}
            </div>

            {/* Output Section */}
            <div className="lg:col-span-8">
                {isLoading && (
                    <div className="flex flex-col items-center justify-center h-full bg-gray-800 rounded-2xl border border-gray-700 p-8">
                        <Spinner className="w-16 h-16 mb-6" />
                        <p className="text-xl font-medium text-gray-300">{loadingMessage}</p>
                        <p className="text-gray-400 mt-2">AI is working its magic. This may take a moment...</p>
                    </div>
                )}
                {!isLoading && generatedResults.length === 0 && (
                     <div className="flex flex-col items-center justify-center text-center h-full bg-gray-800 rounded-2xl border-2 border-dashed border-gray-700 p-8">
                        <SparklesIcon className="w-16 h-16 text-gray-600 mb-4" />
                        <h3 className="text-2xl font-semibold text-gray-400">Your Generated Campaign Will Appear Here</h3>
                        <p className="text-gray-500 mt-2">Upload your images and click "Generate Campaign" to get started.</p>
                    </div>
                )}
                {!isLoading && generatedResults.length > 0 && (
                    <div className="space-y-8">
                        <div>
                            <h2 className="text-3xl font-bold mb-4 bg-gradient-to-r from-purple-400 to-pink-500 text-transparent bg-clip-text">Generated Campaign</h2>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {generatedResults.map((result, index) => (
                                    <div key={index} className="bg-gray-800 rounded-2xl overflow-hidden border border-gray-700 shadow-lg flex flex-col">
                                        <div className="aspect-[9/16] bg-gray-900">
                                            <img src={result.image} alt={`Generated Ad ${index + 1}`} className="w-full h-full object-cover" />
                                        </div>
                                        <div className="p-4 flex flex-col flex-grow">
                                            <p className="text-sm text-gray-300 font-mono mb-4 flex-grow">{result.script}</p>
                                            <div className="grid grid-cols-2 gap-2 mt-auto">
                                                <button
                                                    onClick={() => handleDownload(result.image, index)}
                                                    className="w-full flex items-center justify-center gap-2 text-sm font-semibold py-2 px-4 rounded-lg transition-colors duration-200 bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-opacity-50"
                                                >
                                                    <DownloadIcon className="w-4 h-4" />
                                                    Download
                                                </button>
                                                <button
                                                    onClick={() => handleCopy(result.script, index)}
                                                    className={`w-full flex items-center justify-center gap-2 text-sm font-semibold py-2 px-4 rounded-lg transition-colors duration-200 ${
                                                        copiedIndex === index 
                                                        ? 'bg-green-600 hover:bg-green-700' 
                                                        : 'bg-purple-600 hover:bg-purple-700'
                                                    } focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50`}
                                                >
                                                    {copiedIndex === index ? <CheckIcon className="w-4 h-4" /> : <CopyIcon className="w-4 h-4" />}
                                                    {copiedIndex === index ? 'Copied!' : 'Copy Prompt'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
      </main>
    </div>
  );
};

export default App;