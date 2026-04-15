import React, { useState, useRef, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { ArrowLeft, Download, RefreshCw, PenTool, Check, Info, Maximize, Trash2, RotateCw, ZoomIn, Eraser } from 'lucide-react';
import Cropper from 'react-easy-crop';
import { cn } from '../../lib/utils';
import StepIndicator from '../StepIndicator';
import FAQSection from '../FAQSection';
import toast from 'react-hot-toast';

interface SignatureResizerProps {
  onBack: () => void;
}

const STEPS = [
  { id: 1, name: 'Upload' },
  { id: 2, name: 'Adjust' },
  { id: 3, name: 'Download' },
];

const FAQS = [
  {
    question: "How do I remove the background from my signature?",
    answer: "Our tool has a 'Remove Background' toggle that uses a smart thresholding algorithm to make the white background transparent, leaving only the signature."
  },
  {
    question: "What is the best size for a digital signature?",
    answer: "Most government portals require signatures around 400x200 px or 200x100 px. You can manually set these dimensions in the tool."
  },
  {
    question: "Why is my signature looking blurry?",
    answer: "Ensure you upload a high-resolution photo of your signature. Our tool maintains the quality while resizing, but the source image quality matters."
  }
];

export default function SignatureResizer({ onBack }: SignatureResizerProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [image, setImage] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [width, setWidth] = useState(400);
  const [height, setHeight] = useState(200);
  const [maxKb, setMaxKb] = useState(20);
  const [removeBg, setRemoveBg] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File too large! Please upload an image under 5MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        setImage(e.target?.result as string);
        setCurrentStep(2);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false
  } as any);

  const onCropComplete = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const generateProcessedImage = async () => {
    if (!image || !croppedAreaPixels) return;
    setIsProcessing(true);
    
    const img = new Image();
    img.src = image;
    await new Promise((resolve) => (img.onload = resolve));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = width;
    canvas.height = height;

    // Apply rotation and draw
    const rotateRad = (rotation * Math.PI) / 180;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(rotateRad);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);

    if (removeBg) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Draw cropped image
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = croppedAreaPixels.width;
    tempCanvas.height = croppedAreaPixels.height;
    const tempCtx = tempCanvas.getContext('2d');
    if (tempCtx) {
      tempCtx.drawImage(
        img,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        croppedAreaPixels.width,
        croppedAreaPixels.height
      );

      if (removeBg) {
        const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // If pixel is close to white, make it transparent
          if (r > 200 && g > 200 && b > 200) {
            data[i + 3] = 0;
          }
        }
        tempCtx.putImageData(imageData, 0, 0);
      }
      
      ctx.drawImage(tempCanvas, 0, 0, width, height);
    }

    // Compression logic
    let quality = 0.9;
    let format = removeBg ? 'image/png' : 'image/jpeg';
    let dataUrl = canvas.toDataURL(format, quality);
    let size = Math.round((dataUrl.length * 3) / 4 / 1024);

    if (!removeBg) {
      while (size > maxKb && quality > 0.1) {
        quality -= 0.05;
        dataUrl = canvas.toDataURL(format, quality);
        size = Math.round((dataUrl.length * 3) / 4 / 1024);
      }
    }

    setProcessedImage(dataUrl);
    setFileSize(size);
    setIsProcessing(false);
    setCurrentStep(3);
    toast.success("Signature processed!");
  };

  const handleDownload = () => {
    if (!processedImage) return;
    const link = document.createElement('a');
    link.href = processedImage;
    link.download = `signature-${Date.now()}.${removeBg ? 'png' : 'jpg'}`;
    link.click();
    toast.success("Download started!");
  };

  const reset = () => {
    setImage(null);
    setProcessedImage(null);
    setCurrentStep(1);
    setZoom(1);
    setRotation(0);
  };

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="p-2 rounded-full hover:bg-white/5 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h2 className="text-3xl font-bold">Signature Crop & Resizer</h2>
            <p className="text-elegant-text-dim">Professional signature adjustment for any document</p>
          </div>
        </div>
        {image && (
          <button
            onClick={reset}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-red-500/10 text-elegant-text-dim hover:text-red-400 rounded-xl transition-all border border-elegant-border"
          >
            <Trash2 className="w-4 h-4" />
            Reset
          </button>
        )}
      </div>

      <StepIndicator steps={STEPS} currentStep={currentStep} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Configuration */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass p-6 rounded-3xl space-y-6">
            <div className="space-y-4">
              <label className="text-[10px] font-bold text-elegant-text-dim uppercase tracking-widest">Target Dimensions</label>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] text-elegant-text-dim">Width (px)</span>
                  <input 
                    type="number" 
                    value={width} 
                    onChange={(e) => setWidth(Number(e.target.value))}
                    className="w-full p-3 rounded-xl border border-elegant-border bg-white/5 focus:ring-2 focus:ring-elegant-primary outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-elegant-text-dim">Height (px)</span>
                  <input 
                    type="number" 
                    value={height} 
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="w-full p-3 rounded-xl border border-elegant-border bg-white/5 focus:ring-2 focus:ring-elegant-primary outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[10px] font-bold text-elegant-text-dim uppercase tracking-widest">Max File Size (KB)</label>
              <input 
                type="number" 
                value={maxKb} 
                onChange={(e) => setMaxKb(Number(e.target.value))}
                className="w-full p-3 rounded-xl border border-elegant-border bg-white/5 focus:ring-2 focus:ring-elegant-primary outline-none"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl border border-elegant-border bg-white/5">
              <div className="flex items-center gap-3">
                <Eraser className="w-5 h-5 text-elegant-text-dim" />
                <span className="font-medium text-sm">Remove Background</span>
              </div>
              <button 
                onClick={() => setRemoveBg(!removeBg)}
                className={cn(
                  "w-12 h-6 rounded-full transition-all relative",
                  removeBg ? "bg-elegant-primary" : "bg-white/10"
                )}
              >
                <div className={cn(
                  "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
                  removeBg ? "left-7" : "left-1"
                )} />
              </button>
            </div>
          </div>

          <div className="bg-elegant-secondary/10 p-6 rounded-3xl border border-elegant-secondary/20 flex gap-4">
            <Info className="w-6 h-6 text-elegant-secondary flex-shrink-0" />
            <div className="text-sm text-elegant-text-dim">
              <p className="font-bold text-white mb-1">Pro Tip</p>
              <p>For best results, use a dark pen on plain white paper and ensure good lighting when taking the photo.</p>
            </div>
          </div>
        </div>

        {/* Right: Main Area */}
        <div className="lg:col-span-8 space-y-6">
          {currentStep === 1 && (
            <div 
              {...getRootProps()} 
              className={cn(
                "glass p-12 rounded-[40px] min-h-[400px] flex flex-col items-center justify-center border-2 border-dashed cursor-pointer transition-all",
                isDragActive ? "border-elegant-primary bg-elegant-primary/10" : "border-elegant-border hover:border-elegant-primary/30"
              )}
            >
              <input {...getInputProps()} />
              <div className="w-20 h-20 rounded-full bg-elegant-primary/10 flex items-center justify-center mb-6 text-elegant-primary">
                <PenTool className="w-10 h-10" />
              </div>
              <h3 className="text-2xl font-bold mb-2">Upload your signature</h3>
              <p className="text-elegant-text-dim text-center max-w-xs">Drag and drop your signature image here, or click to browse</p>
            </div>
          )}

          {currentStep === 2 && image && (
            <div className="glass p-8 rounded-[40px] space-y-8">
              <div className="relative h-[400px] w-full bg-black/20 rounded-3xl overflow-hidden border border-elegant-border">
                <Cropper
                  image={image}
                  crop={crop}
                  zoom={zoom}
                  rotation={rotation}
                  aspect={width / height}
                  onCropChange={setCrop}
                  onCropComplete={onCropComplete}
                  onZoomChange={setZoom}
                  onRotationChange={setRotation}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-elegant-text-dim uppercase flex items-center gap-2">
                      <ZoomIn className="w-4 h-4" /> Zoom
                    </label>
                    <span className="text-xs font-bold">{Math.round(zoom * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    value={zoom}
                    min={1}
                    max={3}
                    step={0.1}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-elegant-primary"
                  />
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-elegant-text-dim uppercase flex items-center gap-2">
                      <RotateCw className="w-4 h-4" /> Rotation
                    </label>
                    <span className="text-xs font-bold">{rotation}°</span>
                  </div>
                  <input
                    type="range"
                    value={rotation}
                    min={0}
                    max={360}
                    step={1}
                    onChange={(e) => setRotation(Number(e.target.value))}
                    className="w-full accent-elegant-primary"
                  />
                </div>
              </div>

              <button
                onClick={generateProcessedImage}
                disabled={isProcessing}
                className="w-full flex items-center justify-center gap-2 px-8 py-4 bg-elegant-primary hover:bg-elegant-primary/90 text-white rounded-2xl font-bold shadow-xl shadow-elegant-primary/25 transition-all"
              >
                {isProcessing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Maximize className="w-5 h-5" />}
                Process Signature & Preview
              </button>
            </div>
          )}

          {currentStep === 3 && processedImage && (
            <div className="glass p-8 rounded-[40px] flex flex-col items-center space-y-8 animate-in fade-in zoom-in-95">
              <div className="relative group p-4 border border-dashed border-elegant-border rounded-xl">
                <img 
                  src={processedImage} 
                  alt="Processed" 
                  className={cn(
                    "relative shadow-lg",
                    removeBg ? "bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" : "bg-white"
                  )}
                  style={{ 
                    width: '100%',
                    maxWidth: '500px'
                  }}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4 w-full max-w-md">
                <div className="text-center p-4 rounded-2xl bg-white/5 border border-elegant-border">
                  <p className="text-[10px] font-bold text-elegant-text-dim uppercase mb-1">Dimensions</p>
                  <p className="text-xl font-bold">{width} × {height} px</p>
                </div>
                <div className="text-center p-4 rounded-2xl bg-white/5 border border-elegant-border">
                  <p className="text-[10px] font-bold text-elegant-text-dim uppercase mb-1">File Size</p>
                  <p className="text-xl font-bold text-emerald-400">{fileSize} KB</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
                <button
                  onClick={() => setCurrentStep(2)}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-bold border border-elegant-border transition-all"
                >
                  <RefreshCw className="w-5 h-5" />
                  Back to Adjust
                </button>
                <button
                  onClick={handleDownload}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-elegant-primary hover:bg-elegant-primary/90 text-white rounded-2xl font-bold shadow-xl shadow-elegant-primary/25 transition-all"
                >
                  <Download className="w-5 h-5" />
                  Download
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <FAQSection faqs={FAQS} />
    </div>
  );
}
