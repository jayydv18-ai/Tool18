import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  ArrowLeft, FileText, Image as ImageIcon, Download, 
  RefreshCw, Trash2, Settings, FileArchive, FileUp, FileDown, Zap, Plus
} from 'lucide-react';
import { cn } from '../../lib/utils';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import * as pdfjsLib from 'pdfjs-dist';
// @ts-ignore
import pdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

interface FileConverterProps {
  onBack: () => void;
}

type TabType = 'compress' | 'jpg2pdf' | 'pdf2jpg';

export default function FileConverter({ onBack }: FileConverterProps) {
  const [activeTab, setActiveTab] = useState<TabType>('compress');

  // Compress State
  const [compressImage, setCompressImage] = useState<string | null>(null);
  const [compressFile, setCompressFile] = useState<File | null>(null);
  const [targetKb, setTargetKb] = useState<number>(100);
  const [compressedImage, setCompressedImage] = useState<string | null>(null);
  const [compressedSize, setCompressedSize] = useState<number>(0);
  const [isCompressing, setIsCompressing] = useState(false);

  // JPG2PDF State
  const [jpgFiles, setJpgFiles] = useState<{url: string, file: File}[]>([]);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // PDF2JPG State
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [extractedImages, setExtractedImages] = useState<string[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);

  // --- Dropzone Handlers ---
  const onDropCompress = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setCompressFile(file);
      const reader = new FileReader();
      reader.onload = (e) => setCompressImage(e.target?.result as string);
      reader.readAsDataURL(file);
      setCompressedImage(null);
    }
  }, []);

  const { getRootProps: getCompressProps, getInputProps: getCompressInputProps, isDragActive: isCompressDrag } = useDropzone({
    onDrop: onDropCompress,
    accept: { 'image/*': [] },
    multiple: false
  } as any);

  const onDropJpg2Pdf = useCallback((acceptedFiles: File[]) => {
    acceptedFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        setJpgFiles(prev => [...prev, { url: e.target?.result as string, file }]);
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const { getRootProps: getJpg2PdfProps, getInputProps: getJpg2PdfInputProps, isDragActive: isJpg2PdfDrag } = useDropzone({
    onDrop: onDropJpg2Pdf,
    accept: { 'image/jpeg': [], 'image/png': [], 'image/jpg': [] }
  } as any);

  const onDropPdf2Jpg = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setPdfFile(file);
      setExtractedImages([]);
    }
  }, []);

  const { getRootProps: getPdf2JpgProps, getInputProps: getPdf2JpgInputProps, isDragActive: isPdf2JpgDrag } = useDropzone({
    onDrop: onDropPdf2Jpg,
    accept: { 'application/pdf': [] },
    multiple: false
  } as any);

  // --- Action Handlers ---
  const handleCompress = async () => {
    if (!compressImage) return;
    setIsCompressing(true);
    
    try {
      const img = new Image();
      img.src = compressImage;
      await new Promise(resolve => img.onload = resolve);

      let canvas = document.createElement('canvas');
      let ctx = canvas.getContext('2d')!;
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      let quality = 0.9;
      let dataUrl = canvas.toDataURL('image/jpeg', quality);
      let sizeKb = Math.round((dataUrl.length * 3) / 4 / 1024);
      
      let scale = 1;

      while (sizeKb > targetKb) {
        if (quality > 0.1) {
          quality -= 0.1;
        } else {
          scale -= 0.1;
          if (scale <= 0.1) break;
          
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          quality = 0.5;
        }
        dataUrl = canvas.toDataURL('image/jpeg', quality);
        sizeKb = Math.round((dataUrl.length * 3) / 4 / 1024);
      }

      setCompressedImage(dataUrl);
      setCompressedSize(sizeKb);
      toast.success('Image compressed successfully!');
    } catch (error) {
      toast.error('Failed to compress image');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleJpgToPdf = async () => {
    if (jpgFiles.length === 0) return;
    setIsGeneratingPdf(true);
    toast.loading('Generating PDF...', { id: 'pdf-gen' });

    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      for (let i = 0; i < jpgFiles.length; i++) {
        if (i > 0) pdf.addPage();
        
        const img = new Image();
        img.src = jpgFiles[i].url;
        await new Promise(resolve => img.onload = resolve);

        const imgRatio = img.width / img.height;
        const pdfRatio = pdfWidth / pdfHeight;

        let finalWidth = pdfWidth;
        let finalHeight = pdfWidth / imgRatio;

        if (finalHeight > pdfHeight) {
          finalHeight = pdfHeight;
          finalWidth = pdfHeight * imgRatio;
        }

        const x = (pdfWidth - finalWidth) / 2;
        const y = (pdfHeight - finalHeight) / 2;

        pdf.addImage(img.src, 'JPEG', x, y, finalWidth, finalHeight);
      }

      pdf.save(`converted-${Date.now()}.pdf`);
      toast.success('PDF generated successfully!', { id: 'pdf-gen' });
    } catch (error) {
      toast.error('Failed to generate PDF', { id: 'pdf-gen' });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePdfToJpg = async () => {
    if (!pdfFile) return;
    setIsExtracting(true);
    toast.loading('Extracting pages...', { id: 'pdf-ext' });

    try {
      const arrayBuffer = await pdfFile.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const numPages = pdf.numPages;
      const images: string[] = [];

      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2 });
        
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d')!;
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({ canvasContext: ctx, viewport } as any).promise;
        images.push(canvas.toDataURL('image/jpeg', 0.9));
      }

      setExtractedImages(images);
      toast.success(`Extracted ${numPages} pages!`, { id: 'pdf-ext' });
    } catch (error) {
      console.error(error);
      toast.error('Failed to extract PDF', { id: 'pdf-ext' });
    } finally {
      setIsExtracting(false);
    }
  };

  const downloadExtractedZip = async () => {
    if (extractedImages.length === 0) return;
    toast.loading('Creating ZIP...', { id: 'zip-gen' });
    try {
      const zip = new JSZip();
      extractedImages.forEach((dataUrl, i) => {
        const base64Data = dataUrl.split(',')[1];
        zip.file(`page-${i + 1}.jpg`, base64Data, { base64: true });
      });
      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `extracted-pages-${Date.now()}.zip`);
      toast.success('ZIP downloaded!', { id: 'zip-gen' });
    } catch (error) {
      toast.error('Failed to create ZIP', { id: 'zip-gen' });
    }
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
            <h2 className="text-3xl font-bold">File Converter Pro</h2>
            <p className="text-elegant-text-dim">Compress images and convert between PDF/JPG formats</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex p-1 bg-white/5 rounded-2xl border border-elegant-border w-full max-w-2xl mx-auto">
        <button
          onClick={() => setActiveTab('compress')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all",
            activeTab === 'compress' ? "bg-elegant-primary text-white shadow-lg" : "text-elegant-text-dim hover:text-white hover:bg-white/5"
          )}
        >
          <Zap className="w-4 h-4" /> Image Compressor
        </button>
        <button
          onClick={() => setActiveTab('jpg2pdf')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all",
            activeTab === 'jpg2pdf' ? "bg-elegant-primary text-white shadow-lg" : "text-elegant-text-dim hover:text-white hover:bg-white/5"
          )}
        >
          <FileUp className="w-4 h-4" /> JPG to PDF
        </button>
        <button
          onClick={() => setActiveTab('pdf2jpg')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all",
            activeTab === 'pdf2jpg' ? "bg-elegant-primary text-white shadow-lg" : "text-elegant-text-dim hover:text-white hover:bg-white/5"
          )}
        >
          <FileDown className="w-4 h-4" /> PDF to JPG
        </button>
      </div>

      <div className="max-w-4xl mx-auto">
        {/* --- Image Compressor Tab --- */}
        {activeTab === 'compress' && (
          <div className="glass p-8 rounded-[40px] space-y-8 animate-in fade-in slide-in-from-bottom-4">
            {!compressImage ? (
              <div 
                {...getCompressProps()} 
                className={cn(
                  "p-12 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all",
                  isCompressDrag ? "border-elegant-primary bg-elegant-primary/10" : "border-elegant-border hover:border-elegant-primary/30 bg-white/5"
                )}
              >
                <input {...getCompressInputProps()} />
                <div className="w-16 h-16 rounded-full bg-elegant-primary/10 flex items-center justify-center text-elegant-primary mb-4">
                  <ImageIcon className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold mb-2">Upload Image to Compress</h3>
                <p className="text-elegant-text-dim text-sm">Drag & drop or click to select</p>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold">Compress Image</h3>
                  <button onClick={() => { setCompressImage(null); setCompressedImage(null); }} className="text-red-400 hover:text-red-300 flex items-center gap-2 text-sm font-bold">
                    <Trash2 className="w-4 h-4" /> Clear
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <div className="aspect-square rounded-2xl overflow-hidden border border-elegant-border bg-black/20 flex items-center justify-center p-4">
                      <img src={compressImage} alt="Original" className="max-w-full max-h-full object-contain" />
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-bold text-elegant-text-dim uppercase">Original Size</p>
                      <p className="text-lg font-bold">{compressFile ? Math.round(compressFile.size / 1024) : 0} KB</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-4 p-6 rounded-3xl bg-white/5 border border-elegant-border">
                      <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest flex items-center gap-2">
                        <Settings className="w-4 h-4" /> Target Size (KB)
                      </label>
                      <input 
                        type="number" 
                        value={targetKb} 
                        onChange={(e) => setTargetKb(Number(e.target.value))}
                        className="w-full p-4 rounded-2xl border border-elegant-border bg-black/20 focus:ring-2 focus:ring-elegant-primary outline-none text-xl font-bold"
                      />
                      <button
                        onClick={handleCompress}
                        disabled={isCompressing}
                        className="w-full py-4 bg-elegant-primary hover:bg-elegant-primary/90 text-white rounded-2xl font-bold shadow-xl shadow-elegant-primary/25 transition-all flex items-center justify-center gap-2"
                      >
                        {isCompressing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}
                        Compress Now
                      </button>
                    </div>

                    {compressedImage && (
                      <div className="p-6 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 space-y-4 animate-in zoom-in-95">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-xs font-bold text-emerald-500/70 uppercase">New Size</p>
                            <p className="text-2xl font-black text-emerald-400">{compressedSize} KB</p>
                          </div>
                          <a 
                            href={compressedImage} 
                            download={`compressed-${Date.now()}.jpg`}
                            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/25"
                          >
                            <Download className="w-4 h-4" /> Download
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* --- JPG to PDF Tab --- */}
        {activeTab === 'jpg2pdf' && (
          <div className="glass p-8 rounded-[40px] space-y-8 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">JPG to PDF Converter</h3>
                <p className="text-sm text-elegant-text-dim">Combine multiple images into a single PDF document</p>
              </div>
              {jpgFiles.length > 0 && (
                <button onClick={() => setJpgFiles([])} className="text-red-400 hover:text-red-300 flex items-center gap-2 text-sm font-bold">
                  <Trash2 className="w-4 h-4" /> Clear All
                </button>
              )}
            </div>

            <div 
              {...getJpg2PdfProps()} 
              className={cn(
                "p-8 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all",
                isJpg2PdfDrag ? "border-elegant-primary bg-elegant-primary/10" : "border-elegant-border hover:border-elegant-primary/30 bg-white/5"
              )}
            >
              <input {...getJpg2PdfInputProps()} />
              <div className="w-12 h-12 rounded-full bg-elegant-primary/10 flex items-center justify-center text-elegant-primary mb-3">
                <Plus className="w-6 h-6" />
              </div>
              <p className="font-bold">Click or drag images here</p>
            </div>

            {jpgFiles.length > 0 && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {jpgFiles.map((file, i) => (
                    <div key={i} className="relative group aspect-square rounded-2xl overflow-hidden border border-elegant-border bg-black/20">
                      <img src={file.url} alt={`Upload ${i}`} className="w-full h-full object-cover" />
                      <button 
                        onClick={() => setJpgFiles(prev => prev.filter((_, idx) => idx !== i))}
                        className="absolute inset-0 bg-red-500/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white"
                      >
                        <Trash2 className="w-6 h-6" />
                      </button>
                      <div className="absolute top-2 left-2 w-6 h-6 bg-black/50 backdrop-blur-md rounded-full flex items-center justify-center text-xs font-bold text-white">
                        {i + 1}
                      </div>
                    </div>
                  ))}
                </div>
                
                <button
                  onClick={handleJpgToPdf}
                  disabled={isGeneratingPdf}
                  className="w-full py-4 bg-elegant-primary hover:bg-elegant-primary/90 text-white rounded-2xl font-bold shadow-xl shadow-elegant-primary/25 transition-all flex items-center justify-center gap-2"
                >
                  {isGeneratingPdf ? <RefreshCw className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
                  Generate PDF ({jpgFiles.length} pages)
                </button>
              </div>
            )}
          </div>
        )}

        {/* --- PDF to JPG Tab --- */}
        {activeTab === 'pdf2jpg' && (
          <div className="glass p-8 rounded-[40px] space-y-8 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">PDF to JPG Converter</h3>
                <p className="text-sm text-elegant-text-dim">Extract all pages from a PDF as high-quality JPG images</p>
              </div>
              {pdfFile && (
                <button onClick={() => { setPdfFile(null); setExtractedImages([]); }} className="text-red-400 hover:text-red-300 flex items-center gap-2 text-sm font-bold">
                  <Trash2 className="w-4 h-4" /> Clear
                </button>
              )}
            </div>

            {!pdfFile ? (
              <div 
                {...getPdf2JpgProps()} 
                className={cn(
                  "p-12 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all",
                  isPdf2JpgDrag ? "border-elegant-primary bg-elegant-primary/10" : "border-elegant-border hover:border-elegant-primary/30 bg-white/5"
                )}
              >
                <input {...getPdf2JpgInputProps()} />
                <div className="w-16 h-16 rounded-full bg-elegant-primary/10 flex items-center justify-center text-elegant-primary mb-4">
                  <FileText className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold mb-2">Upload PDF File</h3>
                <p className="text-elegant-text-dim text-sm">Drag & drop or click to select</p>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="p-6 rounded-3xl bg-white/5 border border-elegant-border flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center text-red-400">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-bold">{pdfFile.name}</p>
                      <p className="text-xs text-elegant-text-dim">{Math.round(pdfFile.size / 1024)} KB</p>
                    </div>
                  </div>
                  {extractedImages.length === 0 && (
                    <button
                      onClick={handlePdfToJpg}
                      disabled={isExtracting}
                      className="px-6 py-3 bg-elegant-primary hover:bg-elegant-primary/90 text-white rounded-xl font-bold shadow-lg shadow-elegant-primary/25 transition-all flex items-center gap-2"
                    >
                      {isExtracting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                      Extract Pages
                    </button>
                  )}
                </div>

                {extractedImages.length > 0 && (
                  <div className="space-y-6 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold">Extracted Pages ({extractedImages.length})</h4>
                      <button
                        onClick={downloadExtractedZip}
                        className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/25"
                      >
                        <FileArchive className="w-4 h-4" /> Download All (ZIP)
                      </button>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {extractedImages.map((img, i) => (
                        <div key={i} className="relative group aspect-[1/1.4] rounded-2xl overflow-hidden border border-elegant-border bg-white">
                          <img src={img} alt={`Page ${i + 1}`} className="w-full h-full object-contain" />
                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <a 
                              href={img} 
                              download={`page-${i + 1}.jpg`}
                              className="p-3 bg-white text-black rounded-full hover:scale-110 transition-transform"
                            >
                              <Download className="w-5 h-5" />
                            </a>
                          </div>
                          <div className="absolute top-2 left-2 w-6 h-6 bg-black/50 backdrop-blur-md rounded-full flex items-center justify-center text-xs font-bold text-white">
                            {i + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
