import React, { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  Download, 
  User, 
  IdCard, 
  Image as ImageIcon,
  Printer,
  Upload,
  CheckCircle2,
  Trash2,
  Maximize,
  ZoomIn,
  RotateCw,
  Layout,
  Grid,
  RefreshCw
} from 'lucide-react';
import Cropper from 'react-easy-crop';
import { cn } from '../../lib/utils';
import { IDCardData } from '../../types';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import StepIndicator from '../StepIndicator';
import FAQSection from '../FAQSection';
import toast from 'react-hot-toast';

interface IDCardMakerProps {
  onBack: () => void;
}

const STEPS = [
  { id: 1, name: 'Details' },
  { id: 2, name: 'Photo' },
  { id: 3, name: 'Preview' },
];

const FAQS = [
  {
    question: "What is the standard size for an ID card?",
    answer: "The standard CR80 size is 85.6mm x 54mm. Our tool generates PDFs in this exact size for perfect printing."
  },
  {
    question: "Can I print multiple ID cards on one A4 sheet?",
    answer: "Yes, our tool provides an A4 print layout preview where you can see how the card will look when printed on a standard sheet."
  },
  {
    question: "Is my data stored on your server?",
    answer: "No, all processing happens locally in your browser. Your photos and personal details never leave your device."
  }
];

const INITIAL_DATA: IDCardData = {
  name: 'Rahul Sharma',
  fatherName: 'Mr. Suresh Sharma',
  dob: '15/08/2005',
  idNumber: 'CSC-2024-001',
  address: 'Sector 62, Noida, UP',
};

export default function IDCardMaker({ onBack }: IDCardMakerProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [data, setData] = useState<IDCardData>(INITIAL_DATA);
  const [photo, setPhoto] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [cardType, setCardType] = useState<'vertical' | 'horizontal'>('vertical');
  const [template, setTemplate] = useState<'modern' | 'classic'>('modern');
  
  // Cropper state
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [croppedPhoto, setCroppedPhoto] = useState<string | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'photo' | 'logo' | 'signature') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (type === 'photo') {
          setPhoto(result);
          setCurrentStep(2);
        }
        if (type === 'logo') setLogo(result);
        if (type === 'signature') setSignature(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const onCropComplete = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const generateCroppedPhoto = async () => {
    if (!photo || !croppedAreaPixels) return;
    
    const img = new Image();
    img.src = photo;
    await new Promise((resolve) => (img.onload = resolve));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = croppedAreaPixels.width;
    canvas.height = croppedAreaPixels.height;

    ctx.drawImage(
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

    setCroppedPhoto(canvas.toDataURL('image/jpeg'));
    setCurrentStep(3);
    toast.success("Photo adjusted!");
  };

  const downloadCard = async () => {
    if (!cardRef.current) return;
    toast.loading("Generating PDF...", { id: 'download' });
    try {
      const canvas = await html2canvas(cardRef.current, { scale: 3, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF(cardType === 'vertical' ? 'p' : 'l', 'mm', [85.6, 54]);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`id-card-${data.name.replace(/\s+/g, '-').toLowerCase()}.pdf`);
      toast.success("Download successful!", { id: 'download' });
    } catch (error) {
      toast.error("Failed to generate PDF", { id: 'download' });
    }
  };

  const reset = () => {
    setData(INITIAL_DATA);
    setPhoto(null);
    setCroppedPhoto(null);
    setLogo(null);
    setSignature(null);
    setCurrentStep(1);
    toast.success("Form reset");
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
            <h2 className="text-3xl font-bold">ID Card Maker</h2>
            <p className="text-elegant-text-dim">Professional identity cards with custom templates</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={reset}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-red-500/10 text-elegant-text-dim hover:text-red-400 rounded-xl transition-all border border-elegant-border"
          >
            <Trash2 className="w-4 h-4" />
            Reset
          </button>
        </div>
      </div>

      <StepIndicator steps={STEPS} currentStep={currentStep} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Controls */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass p-6 rounded-3xl space-y-6">
            <div className="space-y-3">
              <label className="text-[10px] font-bold text-elegant-text-dim uppercase tracking-widest">Orientation</label>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => setCardType('vertical')}
                  className={cn(
                    "flex items-center justify-center gap-2 p-3 rounded-xl border transition-all font-bold text-sm",
                    cardType === 'vertical' ? "border-elegant-primary bg-elegant-primary/10 text-white" : "border-elegant-border text-elegant-text-dim hover:bg-white/5"
                  )}
                >
                  <Layout className="w-4 h-4" /> Vertical
                </button>
                <button 
                  onClick={() => setCardType('horizontal')}
                  className={cn(
                    "flex items-center justify-center gap-2 p-3 rounded-xl border transition-all font-bold text-sm",
                    cardType === 'horizontal' ? "border-elegant-primary bg-elegant-primary/10 text-white" : "border-elegant-border text-elegant-text-dim hover:bg-white/5"
                  )}
                >
                  <Grid className="w-4 h-4" /> Horizontal
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-bold text-elegant-text-dim uppercase tracking-widest">Template Style</label>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => setTemplate('modern')}
                  className={cn(
                    "p-3 rounded-xl border transition-all font-bold text-sm",
                    template === 'modern' ? "border-elegant-primary bg-elegant-primary/10 text-white" : "border-elegant-border text-elegant-text-dim hover:bg-white/5"
                  )}
                >
                  Modern
                </button>
                <button 
                  onClick={() => setTemplate('classic')}
                  className={cn(
                    "p-3 rounded-xl border transition-all font-bold text-sm",
                    template === 'classic' ? "border-elegant-primary bg-elegant-primary/10 text-white" : "border-elegant-border text-elegant-text-dim hover:bg-white/5"
                  )}
                >
                  Classic
                </button>
              </div>
            </div>
          </div>

          <div className="glass p-6 rounded-3xl space-y-4">
            <label className="text-[10px] font-bold text-elegant-text-dim uppercase tracking-widest">Assets</label>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="text-[10px] text-elegant-text-dim">Logo</span>
                <label className="flex flex-col items-center justify-center h-20 border-2 border-dashed border-elegant-border rounded-xl cursor-pointer hover:border-elegant-primary/50 transition-all bg-white/5">
                  <ImageIcon className="w-4 h-4 text-elegant-text-dim" />
                  <input type="file" className="hidden" onChange={(e) => handleFileChange(e, 'logo')} />
                </label>
              </div>
              <div className="space-y-2">
                <span className="text-[10px] text-elegant-text-dim">Signature</span>
                <label className="flex flex-col items-center justify-center h-20 border-2 border-dashed border-elegant-border rounded-xl cursor-pointer hover:border-elegant-primary/50 transition-all bg-white/5">
                  <Printer className="w-4 h-4 text-elegant-text-dim" />
                  <input type="file" className="hidden" onChange={(e) => handleFileChange(e, 'signature')} />
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Main Area */}
        <div className="lg:col-span-8 space-y-6">
          {currentStep === 1 && (
            <div className="glass p-8 rounded-[40px] space-y-8 animate-in fade-in slide-in-from-bottom-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest">Full Name</label>
                  <input name="name" value={data.name} onChange={handleInputChange} className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 outline-none focus:ring-2 focus:ring-elegant-primary transition-all" placeholder="Enter full name" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest">Father's Name</label>
                  <input name="fatherName" value={data.fatherName} onChange={handleInputChange} className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 outline-none focus:ring-2 focus:ring-elegant-primary transition-all" placeholder="Enter father's name" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest">Date of Birth</label>
                  <input name="dob" value={data.dob} onChange={handleInputChange} className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 outline-none focus:ring-2 focus:ring-elegant-primary transition-all" placeholder="DD/MM/YYYY" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest">ID Number</label>
                  <input name="idNumber" value={data.idNumber} onChange={handleInputChange} className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 outline-none focus:ring-2 focus:ring-elegant-primary transition-all" placeholder="Enter ID number" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest">Address</label>
                <input name="address" value={data.address} onChange={handleInputChange} className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 outline-none focus:ring-2 focus:ring-elegant-primary transition-all" placeholder="Enter full address" />
              </div>

              <div className="pt-4">
                <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest block mb-4">Upload Photo</label>
                <div 
                  className="border-2 border-dashed border-elegant-border rounded-[32px] p-12 text-center cursor-pointer hover:border-elegant-primary/50 transition-all bg-white/5 relative group overflow-hidden"
                  onClick={() => document.getElementById('photo-upload')?.click()}
                >
                  <input id="photo-upload" type="file" className="hidden" onChange={(e) => handleFileChange(e, 'photo')} />
                  <div className="w-16 h-16 rounded-full bg-elegant-primary/10 flex items-center justify-center mx-auto mb-4 text-elegant-primary group-hover:scale-110 transition-transform">
                    <Upload className="w-8 h-8" />
                  </div>
                  <p className="text-xl font-bold mb-1">Click to upload photo</p>
                  <p className="text-sm text-elegant-text-dim">Supports JPG, PNG (Max 5MB)</p>
                </div>
              </div>

              {croppedPhoto && (
                <button
                  onClick={() => setCurrentStep(3)}
                  className="w-full py-4 bg-elegant-primary hover:bg-elegant-primary/90 text-white rounded-2xl font-bold shadow-xl shadow-elegant-primary/25 transition-all"
                >
                  Continue to Preview
                </button>
              )}
            </div>
          )}

          {currentStep === 2 && photo && (
            <div className="glass p-8 rounded-[40px] space-y-8 animate-in fade-in zoom-in-95">
              <div className="relative h-[400px] w-full bg-black/20 rounded-3xl overflow-hidden border border-elegant-border">
                <Cropper
                  image={photo}
                  crop={crop}
                  zoom={zoom}
                  rotation={rotation}
                  aspect={3/4}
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
                onClick={generateCroppedPhoto}
                className="w-full flex items-center justify-center gap-2 px-8 py-4 bg-elegant-primary hover:bg-elegant-primary/90 text-white rounded-2xl font-bold shadow-xl shadow-elegant-primary/25 transition-all"
              >
                <Maximize className="w-5 h-5" />
                Apply Photo & Preview Card
              </button>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-8 animate-in fade-in zoom-in-95">
              <div className="flex flex-col items-center justify-center">
                <div className="bg-white/5 p-12 rounded-[40px] shadow-inner border border-elegant-border">
                  <div style={{ transform: 'scale(1.1)', transformOrigin: 'center' }}>
                    <div 
                      ref={cardRef}
                      className={cn(
                        "bg-white text-slate-900 shadow-2xl overflow-hidden relative border border-slate-200",
                        cardType === 'vertical' ? "w-[240px] h-[380px] rounded-2xl" : "w-[380px] h-[240px] rounded-2xl"
                      )}
                    >
                      {/* Card Header */}
                      <div className={cn(
                        "h-16 p-3 flex items-center gap-3",
                        template === 'modern' ? "bg-gradient-to-r from-elegant-primary to-elegant-secondary" : "bg-slate-800"
                      )}>
                        {logo ? (
                          <img src={logo} alt="Logo" className="w-10 h-10 rounded-full bg-white object-contain" />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                            <IdCard className="text-white w-6 h-6" />
                          </div>
                        )}
                        <div className="text-white">
                          <p className="text-[10px] font-black uppercase tracking-tighter leading-none">Smart CSC</p>
                          <p className="text-[8px] opacity-80 font-bold uppercase tracking-widest">Identity Card</p>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className={cn(
                        "p-4 flex",
                        cardType === 'vertical' ? "flex-col items-center text-center" : "flex-row items-start text-left gap-4"
                      )}>
                        <div className={cn(
                          "border-2 rounded-xl p-1 bg-white shadow-md overflow-hidden",
                          template === 'modern' ? "border-indigo-100" : "border-slate-200",
                          cardType === 'vertical' ? "w-24 h-28 mb-4" : "w-24 h-28"
                        )}>
                          {croppedPhoto ? (
                            <img src={croppedPhoto} alt="User" className="w-full h-full object-cover rounded-lg" />
                          ) : (
                            <div className="w-full h-full bg-slate-50 flex items-center justify-center text-slate-300">
                              <User className="w-12 h-12" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 space-y-2">
                          <h3 className={cn(
                            "text-sm font-black uppercase tracking-tight",
                            template === 'modern' ? "text-indigo-600" : "text-slate-800"
                          )}>{data.name}</h3>
                          <div className="space-y-1 text-[9px] font-bold text-slate-500 uppercase">
                            <p><span className="text-slate-400">F. Name:</span> {data.fatherName}</p>
                            <p><span className="text-slate-400">DOB:</span> {data.dob}</p>
                            <p><span className="text-slate-400">ID No:</span> {data.idNumber}</p>
                            <p className="leading-tight mt-2"><span className="text-slate-400">Address:</span> {data.address}</p>
                          </div>
                        </div>
                      </div>

                      {/* Card Footer */}
                      <div className="absolute bottom-0 left-0 right-0 p-3 flex justify-between items-end border-t border-slate-100">
                        <div className="text-[6px] font-bold text-slate-400 uppercase">
                          <p>Authorized Signatory</p>
                        </div>
                        {signature && (
                          <img src={signature} alt="Sign" className="h-6 object-contain" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md mx-auto">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-bold border border-elegant-border transition-all"
                >
                  <RefreshCw className="w-5 h-5" />
                  Edit Details
                </button>
                <button
                  onClick={downloadCard}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-elegant-primary hover:bg-elegant-primary/90 text-white rounded-2xl font-bold shadow-xl shadow-elegant-primary/25 transition-all"
                >
                  <Download className="w-5 h-5" />
                  Download PDF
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
