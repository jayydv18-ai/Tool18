import React, { useState, useRef, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  ArrowLeft, Download, Printer, Plus, Trash2, Layout, 
  RefreshCw, Image as ImageIcon, CheckCircle2, Crop, FileImage,
  ZoomIn, RotateCw, FileText
} from 'lucide-react';
import { cn } from '../../lib/utils';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import Cropper from 'react-easy-crop';
import StepIndicator from '../StepIndicator';
import toast from 'react-hot-toast';

interface WhatsAppPrintProps {
  onBack: () => void;
}

const STEPS = [
  { id: 1, name: 'Upload' },
  { id: 2, name: 'Crop & Adjust' },
  { id: 3, name: 'Print / Save' },
];

export default function WhatsAppPrint({ onBack }: WhatsAppPrintProps) {
  const [currentStep, setCurrentStep] = useState(1);
  
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);
  
  const [frontCropped, setFrontCropped] = useState<string | null>(null);
  const [backCropped, setBackCropped] = useState<string | null>(null);

  const [cropSide, setCropSide] = useState<'front' | 'back'>('front');
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);

  const [layoutStyle, setLayoutStyle] = useState<'vertical' | 'horizontal'>('vertical');
  const [cardWidth, setCardWidth] = useState(85); // mm
  const [cardHeight, setCardHeight] = useState(55); // mm
  
  const printRef = useRef<HTMLDivElement>(null);

  const onDropFront = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error("File too large! Max 10MB allowed.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => setFrontImage(e.target?.result as string);
      reader.readAsDataURL(file);
    }
  }, []);

  const onDropBack = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error("File too large! Max 10MB allowed.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => setBackImage(e.target?.result as string);
      reader.readAsDataURL(file);
    }
  }, []);

  const { getRootProps: getFrontProps, getInputProps: getFrontInputProps, isDragActive: isFrontDrag } = useDropzone({
    onDrop: onDropFront, accept: { 'image/*': [] }, multiple: false
  } as any);

  const { getRootProps: getBackProps, getInputProps: getBackInputProps, isDragActive: isBackDrag } = useDropzone({
    onDrop: onDropBack, accept: { 'image/*': [] }, multiple: false
  } as any);

  const startScanning = () => {
    if (!frontImage && !backImage) {
      toast.error("Please upload at least one side of the ID card");
      return;
    }
    setCropSide(frontImage ? 'front' : 'back');
    setCurrentStep(2);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  };

  const onCropComplete = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const applyCrop = async () => {
    const imageSrc = cropSide === 'front' ? frontImage : backImage;
    if (!imageSrc || !croppedAreaPixels) return;
    
    toast.loading("Cropping image...", { id: 'crop' });
    try {
      const img = new Image();
      img.src = imageSrc;
      await new Promise((resolve) => (img.onload = resolve));

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;

      // Apply rotation and draw
      const tempCanvas = document.createElement('canvas');
      // Make temp canvas large enough to hold rotated image
      const maxDim = Math.max(img.width, img.height) * 2;
      tempCanvas.width = maxDim;
      tempCanvas.height = maxDim;
      const tempCtx = tempCanvas.getContext('2d');
      if (tempCtx) {
        tempCtx.translate(maxDim / 2, maxDim / 2);
        tempCtx.rotate((rotation * Math.PI) / 180);
        tempCtx.translate(-img.width / 2, -img.height / 2);
        tempCtx.drawImage(img, 0, 0);
      }

      // Calculate offset for cropping from the centered rotated image
      const offsetX = (maxDim - img.width) / 2;
      const offsetY = (maxDim - img.height) / 2;

      ctx.drawImage(
        tempCanvas,
        croppedAreaPixels.x + offsetX,
        croppedAreaPixels.y + offsetY,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        croppedAreaPixels.width,
        croppedAreaPixels.height
      );

      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      
      if (cropSide === 'front') {
        setFrontCropped(dataUrl);
        if (backImage) {
          setCropSide('back');
          setCrop({ x: 0, y: 0 });
          setZoom(1);
          setRotation(0);
        } else {
          setCurrentStep(3);
        }
      } else {
        setBackCropped(dataUrl);
        setCurrentStep(3);
      }
      toast.success("Cropped successfully!", { id: 'crop' });
    } catch (error) {
      toast.error("Failed to crop image", { id: 'crop' });
    }
  };

  const skipCrop = () => {
    if (cropSide === 'front') {
      setFrontCropped(frontImage);
      if (backImage) {
        setCropSide('back');
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setRotation(0);
      } else {
        setCurrentStep(3);
      }
    } else {
      setBackCropped(backImage);
      setCurrentStep(3);
    }
  };

  const downloadPDF = async () => {
    if (!printRef.current) return;
    toast.loading("Generating PDF...", { id: 'pdf' });
    try {
      const canvas = await html2canvas(printRef.current, { scale: 2, useCORS: true, logging: false });
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF('p', 'mm', 'a4');
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
      pdf.save(`smart-id-scan-${Date.now()}.pdf`);
      toast.success("PDF Downloaded!", { id: 'pdf' });
    } catch (error) {
      toast.error("Failed to generate PDF", { id: 'pdf' });
    }
  };

  const downloadJPG = async () => {
    if (!printRef.current) return;
    toast.loading("Generating JPG...", { id: 'jpg' });
    try {
      const canvas = await html2canvas(printRef.current, { scale: 2, useCORS: true, logging: false });
      const link = document.createElement('a');
      link.download = `smart-id-scan-${Date.now()}.jpg`;
      link.href = canvas.toDataURL('image/jpeg', 0.95);
      link.click();
      toast.success("JPG Downloaded!", { id: 'jpg' });
    } catch (error) {
      toast.error("Failed to generate JPG", { id: 'jpg' });
    }
  };

  const handlePrint = () => {
    if (!printRef.current) return;
    const printContent = printRef.current.innerHTML;
    const printWindow = window.open('', '', 'width=800,height=900');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print ID Card</title>
            <style>
              body { margin: 0; padding: 0; display: flex; justify-content: center; background: white; }
              @page { size: A4; margin: 0; }
              .print-container { width: 210mm; height: 297mm; position: relative; background: white; }
              .card-image { object-fit: contain; border: 1px solid #e2e8f0; border-radius: 4px; }
            </style>
          </head>
          <body>
            <div class="print-container">
              ${printContent}
            </div>
            <script>
              window.onload = () => { window.print(); window.close(); }
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const clearAll = () => {
    setFrontImage(null);
    setBackImage(null);
    setFrontCropped(null);
    setBackCropped(null);
    setCurrentStep(1);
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
            <h2 className="text-3xl font-bold">Smart ID Scanner</h2>
            <p className="text-elegant-text-dim">Scan, crop, and print ID cards perfectly on A4</p>
          </div>
        </div>
        {(frontImage || backImage) && (
          <button
            onClick={clearAll}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-red-500/10 text-elegant-text-dim hover:text-red-400 rounded-xl transition-all border border-elegant-border"
          >
            <RefreshCw className="w-4 h-4" />
            Start Over
          </button>
        )}
      </div>

      <StepIndicator steps={STEPS} currentStep={currentStep} />

      {/* STEP 1: UPLOAD */}
      {currentStep === 1 && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <h3 className="text-2xl font-bold">Upload Your ID Card</h3>
            <p className="text-elegant-text-dim">Fast, secure, and professional document scanning directly in your browser. Upload front and back sides of Aadhaar, PAN, or any ID card.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Front Side */}
            <div className="space-y-4">
              <h4 className="font-bold flex items-center gap-2"><FileImage className="w-4 h-4" /> Front Side</h4>
              <div 
                {...getFrontProps()} 
                className={cn(
                  "h-64 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative",
                  isFrontDrag ? "border-elegant-primary bg-elegant-primary/10" : "border-elegant-border hover:border-elegant-primary/30 bg-white/5"
                )}
              >
                <input {...getFrontInputProps()} />
                {frontImage ? (
                  <>
                    <img src={frontImage} alt="Front" className="w-full h-full object-contain p-2" />
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <p className="text-white font-bold">Click to change</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-full bg-elegant-primary/10 flex items-center justify-center text-elegant-primary mb-3">
                      <Plus className="w-6 h-6" />
                    </div>
                    <p className="font-bold text-sm">Click or drag front image</p>
                    <p className="text-xs text-elegant-text-dim mt-1">JPG, PNG up to 10MB</p>
                  </>
                )}
              </div>
            </div>

            {/* Back Side */}
            <div className="space-y-4">
              <h4 className="font-bold flex items-center gap-2"><FileImage className="w-4 h-4" /> Back Side</h4>
              <div 
                {...getBackProps()} 
                className={cn(
                  "h-64 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative",
                  isBackDrag ? "border-elegant-primary bg-elegant-primary/10" : "border-elegant-border hover:border-elegant-primary/30 bg-white/5"
                )}
              >
                <input {...getBackInputProps()} />
                {backImage ? (
                  <>
                    <img src={backImage} alt="Back" className="w-full h-full object-contain p-2" />
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <p className="text-white font-bold">Click to change</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-full bg-elegant-primary/10 flex items-center justify-center text-elegant-primary mb-3">
                      <Plus className="w-6 h-6" />
                    </div>
                    <p className="font-bold text-sm">Click or drag back image</p>
                    <p className="text-xs text-elegant-text-dim mt-1">JPG, PNG up to 10MB</p>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-center pt-4">
            <button
              onClick={startScanning}
              disabled={!frontImage && !backImage}
              className="px-8 py-4 bg-elegant-primary hover:bg-elegant-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl font-bold shadow-xl shadow-elegant-primary/25 transition-all flex items-center gap-2"
            >
              Start Scanning <ArrowLeft className="w-5 h-5 rotate-180" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: CROP */}
      {currentStep === 2 && (
        <div className="glass p-8 rounded-[40px] space-y-8 animate-in fade-in slide-in-from-bottom-4 max-w-4xl mx-auto">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold capitalize">Crop {cropSide} Side</h3>
            <span className="px-4 py-1.5 rounded-full bg-elegant-primary/20 text-elegant-primary text-sm font-bold uppercase tracking-wider">
              {cropSide === 'front' && backImage ? '1 of 2' : (cropSide === 'back' ? '2 of 2' : '1 of 1')}
            </span>
          </div>

          <div className="relative h-[400px] w-full bg-black/20 rounded-3xl overflow-hidden border border-elegant-border">
            <Cropper
              image={cropSide === 'front' ? frontImage! : backImage!}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={cardWidth / cardHeight}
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
                type="range" value={zoom} min={1} max={3} step={0.1}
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
                type="range" value={rotation} min={0} max={360} step={1}
                onChange={(e) => setRotation(Number(e.target.value))}
                className="w-full accent-elegant-primary"
              />
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            <button
              onClick={skipCrop}
              className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-bold border border-elegant-border transition-all"
            >
              Skip Cropping
            </button>
            <button
              onClick={applyCrop}
              className="flex-1 py-4 bg-elegant-primary hover:bg-elegant-primary/90 text-white rounded-2xl font-bold shadow-xl shadow-elegant-primary/25 transition-all flex items-center justify-center gap-2"
            >
              <Crop className="w-5 h-5" /> Apply & Continue
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: LAYOUT & PRINT */}
      {currentStep === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in slide-in-from-bottom-4">
          <div className="lg:col-span-4 space-y-6">
            <div className="glass p-6 rounded-3xl space-y-6">
              <div className="space-y-4">
                <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest flex items-center gap-2">
                  <Layout className="w-4 h-4" /> Layout Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setLayoutStyle('vertical')}
                    className={cn(
                      "p-3 rounded-xl border text-xs font-bold transition-all",
                      layoutStyle === 'vertical' ? "border-elegant-primary bg-elegant-primary/10 text-white" : "border-elegant-border text-elegant-text-dim hover:bg-white/5"
                    )}
                  >
                    Vertical (Stacked)
                  </button>
                  <button
                    onClick={() => setLayoutStyle('horizontal')}
                    className={cn(
                      "p-3 rounded-xl border text-xs font-bold transition-all",
                      layoutStyle === 'horizontal' ? "border-elegant-primary bg-elegant-primary/10 text-white" : "border-elegant-border text-elegant-text-dim hover:bg-white/5"
                    )}
                  >
                    Horizontal (Side-by-Side)
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest flex items-center gap-2">
                  <Crop className="w-4 h-4" /> Card Dimensions
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] text-elegant-text-dim">Width (mm)</span>
                    <input 
                      type="number" value={cardWidth} onChange={(e) => setCardWidth(Number(e.target.value))}
                      className="w-full p-3 rounded-xl border border-elegant-border bg-white/5 focus:ring-2 focus:ring-elegant-primary outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-elegant-text-dim">Height (mm)</span>
                    <input 
                      type="number" value={cardHeight} onChange={(e) => setCardHeight(Number(e.target.value))}
                      className="w-full p-3 rounded-xl border border-elegant-border bg-white/5 focus:ring-2 focus:ring-elegant-primary outline-none"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-elegant-text-dim italic">Default 85x55mm is standard ID size.</p>
              </div>

              <div className="pt-4 space-y-3 border-t border-elegant-border">
                <button
                  onClick={downloadPDF}
                  className="w-full py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold border border-elegant-border transition-all flex items-center justify-center gap-2"
                >
                  <FileText className="w-4 h-4" /> Download PDF
                </button>
                <button
                  onClick={downloadJPG}
                  className="w-full py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold border border-elegant-border transition-all flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" /> Download JPG
                </button>
                <button
                  onClick={handlePrint}
                  className="w-full py-4 bg-elegant-primary hover:bg-elegant-primary/90 text-white rounded-xl font-bold shadow-xl shadow-elegant-primary/25 transition-all flex items-center justify-center gap-2"
                >
                  <Printer className="w-5 h-5" /> Print Directly
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="bg-white/5 p-8 rounded-[40px] overflow-auto max-h-[800px] shadow-inner flex justify-center border border-elegant-border scrollbar-hide">
              <div style={{ transform: 'scale(0.6)', transformOrigin: 'top center', marginBottom: '-40%' }}>
                {/* A4 Paper Container */}
                <div 
                  ref={printRef}
                  className="bg-white shadow-2xl relative"
                  style={{ width: '210mm', height: '297mm', margin: '0 auto' }}
                >
                  <div className={cn(
                    "absolute top-[20mm] left-0 right-0 flex",
                    layoutStyle === 'vertical' ? "flex-col items-center gap-[10mm]" : "flex-row justify-center gap-[10mm]"
                  )}>
                    {frontCropped && (
                      <img 
                        src={frontCropped} 
                        alt="Front" 
                        className="card-image"
                        style={{ width: `${cardWidth}mm`, height: `${cardHeight}mm`, objectFit: 'contain', border: '1px solid #e2e8f0', borderRadius: '4px' }} 
                      />
                    )}
                    {backCropped && (
                      <img 
                        src={backCropped} 
                        alt="Back" 
                        className="card-image"
                        style={{ width: `${cardWidth}mm`, height: `${cardHeight}mm`, objectFit: 'contain', border: '1px solid #e2e8f0', borderRadius: '4px' }} 
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
