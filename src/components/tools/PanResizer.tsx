import React, { useState, useRef, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { ArrowLeft, Download, RefreshCw, Image as ImageIcon, Check, Info, RotateCw, ZoomIn, Maximize, Trash2 } from 'lucide-react';
import Cropper from 'react-easy-crop';
import { cn } from '../../lib/utils';
import StepIndicator from '../StepIndicator';
import FAQSection from '../FAQSection';
import toast from 'react-hot-toast';

interface PanResizerProps {
  onBack: () => void;
}

const PAN_CONFIGS = [
  { id: 'nsdl-photo', label: 'NSDL Photo', width: 197, height: 276, maxKb: 20, desc: '197×276px, ≤20KB', aspect: 197 / 276 },
  { id: 'nsdl-sign', label: 'NSDL Signature', width: 354, height: 157, maxKb: 20, desc: '354×157px, ≤20KB', aspect: 354 / 157 },
  { id: 'uti-photo', label: 'UTI Photo', width: 213, height: 213, maxKb: 20, desc: '213×213px, ≤20KB', aspect: 1 },
  { id: 'uti-sign', label: 'UTI Signature', width: 400, height: 200, maxKb: 20, desc: '400×200px, ≤20KB', aspect: 2 },
  { id: 'custom', label: 'Custom Size', width: 300, height: 300, maxKb: 20, desc: 'Set your own size', aspect: 1 },
];

const STEPS = [
  { id: 1, name: 'Upload' },
  { id: 2, name: 'Adjust' },
  { id: 3, name: 'Download' },
];

const FAQS = [
  {
    question: "What are the official sizes for PAN card photos?",
    answer: "For NSDL, the photo should be 2.5cm x 3.5cm (197x276 px) and under 20KB. For UTI, it should be 213x213 px and under 20KB."
  },
  {
    question: "How do I ensure the file size is under 20KB?",
    answer: "Our tool automatically compresses the image while maintaining quality to meet the specific requirements of NSDL and UTI."
  },
  {
    question: "Can I use this for signatures too?",
    answer: "Yes, we have presets for both NSDL and UTI signature requirements with the correct aspect ratios and size limits."
  }
];

export default function PanResizer({ onBack }: PanResizerProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedConfig, setSelectedConfig] = useState(PAN_CONFIGS[0]);
  const [image, setImage] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [customWidth, setCustomWidth] = useState(300);
  const [customHeight, setCustomHeight] = useState(300);
  const [customMaxKb, setCustomMaxKb] = useState(50);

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
    
    const config = selectedConfig.id === 'custom' 
      ? { ...selectedConfig, width: customWidth, height: customHeight, maxKb: customMaxKb }
      : selectedConfig;

    const img = new Image();
    img.src = image;
    await new Promise((resolve) => (img.onload = resolve));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = config.width;
    canvas.height = config.height;

    // Draw cropped image
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Apply rotation and draw
    const rotateRad = (rotation * Math.PI) / 180;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(rotateRad);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);

    ctx.drawImage(
      img,
      croppedAreaPixels.x,
      croppedAreaPixels.y,
      croppedAreaPixels.width,
      croppedAreaPixels.height,
      0,
      0,
      config.width,
      config.height
    );

    // Compression logic
    let quality = 0.9;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    let size = Math.round((dataUrl.length * 3) / 4 / 1024);

    while (size > config.maxKb && quality > 0.1) {
      quality -= 0.05;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
      size = Math.round((dataUrl.length * 3) / 4 / 1024);
    }

    setProcessedImage(dataUrl);
    setFileSize(size);
    setIsProcessing(false);
    setCurrentStep(3);
    toast.success("Image processed successfully!");
  };

  const handleDownload = () => {
    if (!processedImage) return;
    const link = document.createElement('a');
    link.href = processedImage;
    link.download = `pan-tool-${selectedConfig.id}-${Date.now()}.jpg`;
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
            <h2 className="text-3xl font-bold">PAN Card Photo Resizer</h2>
            <p className="text-elegant-text-dim">Professional image adjustment for PAN applications</p>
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
            <div className="space-y-3">
              <label className="text-[10px] font-bold text-elegant-text-dim uppercase tracking-widest">Select Preset</label>
              <div className="grid grid-cols-1 gap-2">
                {PAN_CONFIGS.map((config) => (
                  <button
                    key={config.id}
                    onClick={() => setSelectedConfig(config)}
                    className={cn(
                      "flex items-center justify-between p-4 rounded-xl border transition-all text-left",
                      selectedConfig.id === config.id 
                        ? "border-elegant-primary bg-elegant-primary/10 text-white" 
                        : "border-elegant-border hover:border-elegant-primary/30"
                    )}
                  >
                    <div>
                      <p className="font-bold">{config.label}</p>
                      <p className="text-xs text-elegant-text-dim">{config.desc}</p>
                    </div>
                    {selectedConfig.id === config.id && <Check className="w-5 h-5 text-elegant-primary" />}
                  </button>
                ))}
              </div>
            </div>

            {selectedConfig.id === 'custom' && (
              <div className="space-y-4 p-4 rounded-2xl bg-white/5 border border-elegant-border animate-in fade-in slide-in-from-top-2">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-elegant-text-dim uppercase">Width (px)</label>
                    <input type="number" value={customWidth} onChange={(e) => setCustomWidth(Number(e.target.value))} className="w-full p-2 rounded-lg bg-white/5 border border-elegant-border outline-none focus:ring-1 focus:ring-elegant-primary" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-elegant-text-dim uppercase">Height (px)</label>
                    <input type="number" value={customHeight} onChange={(e) => setCustomHeight(Number(e.target.value))} className="w-full p-2 rounded-lg bg-white/5 border border-elegant-border outline-none focus:ring-1 focus:ring-elegant-primary" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-elegant-text-dim uppercase">Max Size (KB)</label>
                  <input type="number" value={customMaxKb} onChange={(e) => setCustomMaxKb(Number(e.target.value))} className="w-full p-2 rounded-lg bg-white/5 border border-elegant-border outline-none focus:ring-1 focus:ring-elegant-primary" />
                </div>
              </div>
            )}
          </div>

          <div className="bg-elegant-secondary/10 p-6 rounded-3xl border border-elegant-secondary/20 flex gap-4">
            <Info className="w-6 h-6 text-elegant-secondary flex-shrink-0" />
            <div className="text-sm text-elegant-text-dim">
              <p className="font-bold text-white mb-1">Smart Adjustment</p>
              <p>Use the zoom slider and drag the image to position the face perfectly within the crop area.</p>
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
                <ImageIcon className="w-10 h-10" />
              </div>
              <h3 className="text-2xl font-bold mb-2">Upload your photo</h3>
              <p className="text-elegant-text-dim text-center max-w-xs">Drag and drop your image here, or click to browse from your device</p>
              <div className="mt-8 px-6 py-2 bg-white/5 rounded-full text-xs font-bold text-elegant-text-dim border border-elegant-border">
                Supports JPG, PNG, WEBP (Max 5MB)
              </div>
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
                  aspect={selectedConfig.id === 'custom' ? customWidth / customHeight : selectedConfig.aspect}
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
                Apply Adjustments & Preview
              </button>
            </div>
          )}

          {currentStep === 3 && processedImage && (
            <div className="glass p-8 rounded-[40px] flex flex-col items-center space-y-8 animate-in fade-in zoom-in-95">
              <div className="relative group">
                <div className="absolute -inset-4 bg-gradient-to-r from-elegant-primary to-elegant-secondary rounded-2xl opacity-20 blur-xl"></div>
                <img 
                  src={processedImage} 
                  alt="Processed" 
                  className="relative rounded-lg shadow-2xl border border-elegant-border bg-white"
                  style={{ 
                    width: selectedConfig.width > 300 ? '100%' : selectedConfig.width,
                    maxWidth: '300px'
                  }}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4 w-full max-w-md">
                <div className="text-center p-4 rounded-2xl bg-white/5 border border-elegant-border">
                  <p className="text-[10px] font-bold text-elegant-text-dim uppercase mb-1">Dimensions</p>
                  <p className="text-xl font-bold">
                    {selectedConfig.id === 'custom' ? customWidth : selectedConfig.width} × {selectedConfig.id === 'custom' ? customHeight : selectedConfig.height} px
                  </p>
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
