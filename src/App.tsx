import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, 
  Image as ImageIcon, 
  PenTool, 
  IdCard, 
  Printer, 
  Menu, 
  X, 
  Moon, 
  Sun,
  ChevronRight,
  Download,
  CheckCircle2,
  Info,
  Layout,
  Sparkles
} from 'lucide-react';
import { cn } from './lib/utils';
import { ToolId } from './types';
import { Toaster } from 'react-hot-toast';

// Tool Components
import ResumeMaker from './components/tools/ResumeMaker';
import PanResizer from './components/tools/PanResizer';
import SignatureResizer from './components/tools/SignatureResizer';
import IDCardMaker from './components/tools/IDCardMaker';
import WhatsAppPrint from './components/tools/WhatsAppPrint';
import FileConverter from './components/tools/FileConverter';

const TOOLS = [
  {
    id: 'resume' as ToolId,
    title: 'Resume / CV Maker',
    description: 'Create professional resumes with modern templates and live preview.',
    icon: FileText,
    isNew: true,
  },
  {
    id: 'pan-resize' as ToolId,
    title: 'PAN Card Resizer',
    description: 'Auto-resize photos and signatures for NSDL and UTI PAN applications.',
    icon: ImageIcon,
    isNew: false,
  },
  {
    id: 'sig-resize' as ToolId,
    title: 'Signature Resizer',
    description: 'Crop and resize signatures to specific dimensions and file sizes.',
    icon: PenTool,
    isNew: false,
  },
  {
    id: 'id-card' as ToolId,
    title: 'ID Card Maker',
    description: 'Generate professional identity cards for schools and offices.',
    icon: IdCard,
    isNew: true,
  },
  {
    id: 'whatsapp-print' as ToolId,
    title: 'Smart ID Scanner',
    description: 'Scan, crop, and arrange ID cards (Front & Back) on A4 paper for easy printing.',
    icon: Printer,
    isNew: true,
  },
  {
    id: 'file-converter' as ToolId,
    title: 'File Converter Pro',
    description: 'Compress images by KB/MB and convert between JPG and PDF formats.',
    icon: FileText,
    isNew: true,
  },
];

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const renderTool = () => {
    switch (activeTool) {
      case 'resume': return <ResumeMaker onBack={() => setActiveTool(null)} />;
      case 'pan-resize': return <PanResizer onBack={() => setActiveTool(null)} />;
      case 'sig-resize': return <SignatureResizer onBack={() => setActiveTool(null)} />;
      case 'id-card': return <IDCardMaker onBack={() => setActiveTool(null)} />;
      case 'whatsapp-print': return <WhatsAppPrint onBack={() => setActiveTool(null)} />;
      case 'file-converter': return <FileConverter onBack={() => setActiveTool(null)} />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen flex bg-elegant-bg text-elegant-text selection:bg-elegant-primary/30">
      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            background: '#1e293b',
            color: '#f8fafc',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '16px',
            fontSize: '14px',
            fontWeight: '600',
          },
        }}
      />
      
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-elegant-bg/80 backdrop-blur-2xl border-r border-elegant-border transform transition-transform duration-300 md:relative md:translate-x-0",
        isMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center gap-3 mb-12 cursor-pointer" onClick={() => setActiveTool(null)}>
            <div className="w-10 h-10 icon-box-gradient rounded-xl flex items-center justify-center">
              <Sparkles className="text-white w-6 h-6" />
            </div>
            <span className="text-xl font-extrabold tracking-tight bg-gradient-to-br from-white to-indigo-300 bg-clip-text text-transparent">
              Smart CSC
            </span>
          </div>

          <nav className="flex-1 space-y-2">
            <button 
              onClick={() => { setActiveTool(null); setIsMenuOpen(false); }}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                !activeTool ? "bg-elegant-primary/10 text-white border border-elegant-primary/30" : "text-elegant-text-dim hover:text-white hover:bg-white/5"
              )}
            >
              <Layout className="w-4 h-4" /> Dashboard
            </button>
            
            <div className="pt-4 pb-2">
              <p className="px-4 text-[10px] font-bold text-elegant-text-dim uppercase tracking-widest">Utilities</p>
            </div>

            {TOOLS.map((tool) => (
              <button
                key={tool.id}
                onClick={() => { setActiveTool(tool.id); setIsMenuOpen(false); }}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all text-left relative",
                  activeTool === tool.id ? "bg-elegant-primary/10 text-white border border-elegant-primary/30" : "text-elegant-text-dim hover:text-white hover:bg-white/5"
                )}
              >
                <tool.icon className="w-4 h-4" /> 
                {tool.title}
                {tool.isNew && (
                  <span className="absolute right-4 w-1.5 h-1.5 rounded-full bg-elegant-primary shadow-[0_0_8px_rgba(124,77,255,0.8)]"></span>
                )}
              </button>
            ))}
          </nav>

          <div className="mt-auto pt-6 border-t border-elegant-border flex flex-col gap-4 text-[11px] text-elegant-text-dim">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              System Active
            </div>
            <div className="flex justify-between">
              <span>v2.5.0</span>
              <span>Secure Session</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="md:hidden flex items-center justify-between p-4 bg-elegant-bg/50 backdrop-blur-md border-b border-elegant-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 icon-box-gradient rounded-lg flex items-center justify-center">
              <Sparkles className="text-white w-5 h-5" />
            </div>
            <span className="font-bold">Smart CSC</span>
          </div>
          <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-elegant-text-dim">
            {isMenuOpen ? <X /> : <Menu />}
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-6 md:p-12 scrollbar-hide">
          <AnimatePresence mode="wait">
            {!activeTool ? (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-6xl mx-auto space-y-12"
              >
                <header className="space-y-4">
                  <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight">
                    Hello, VLE Partner 👋
                  </h1>
                  <p className="text-xl text-elegant-text-dim max-w-2xl font-medium">
                    Select a utility below to start processing client documents securely in-browser. No uploads, 100% private.
                  </p>
                </header>

                <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {TOOLS.map((tool, index) => (
                    <motion.div
                      key={tool.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ y: -8, scale: 1.02 }}
                      onClick={() => setActiveTool(tool.id)}
                      className="group relative glass p-8 rounded-[40px] cursor-pointer transition-all hover:border-elegant-primary/50 hover:bg-white/10"
                    >
                      {tool.isNew && (
                        <div className="absolute top-6 right-6">
                          <span className="bg-elegant-primary/20 text-elegant-primary text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border border-elegant-primary/30">
                            New
                          </span>
                        </div>
                      )}
                      <div className="w-16 h-16 icon-box-gradient rounded-3xl flex items-center justify-center mb-8 shadow-xl shadow-elegant-primary/20 group-hover:scale-110 transition-transform">
                        <tool.icon className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="text-2xl font-black mb-3 group-hover:text-elegant-primary transition-colors">{tool.title}</h3>
                      <p className="text-sm text-elegant-text-dim leading-relaxed mb-10 font-medium">
                        {tool.description}
                      </p>
                      <button className="w-full py-4 rounded-2xl bg-white/5 border border-elegant-border text-sm font-bold group-hover:bg-elegant-primary group-hover:border-elegant-primary group-hover:text-white transition-all shadow-lg">
                        Open Utility
                      </button>
                    </motion.div>
                  ))}
                </section>

                {/* Info Cards */}
                <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    { title: 'Privacy Vault', desc: '100% client-side processing. No data ever leaves your browser.', icon: CheckCircle2 },
                    { title: 'Fast Processing', desc: 'Optimized algorithms for instant image and PDF generation.', icon: CheckCircle2 },
                    { title: 'Secure Session', desc: 'Encrypted local storage for your resume and card drafts.', icon: CheckCircle2 },
                  ].map((info, i) => (
                    <div key={i} className="flex gap-4 p-8 rounded-[32px] bg-white/5 border border-elegant-border hover:bg-white/10 transition-colors">
                      <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-elegant-primary/10 flex items-center justify-center text-elegant-primary">
                        <info.icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="font-black text-base mb-1">{info.title}</h4>
                        <p className="text-sm text-elegant-text-dim font-medium">{info.desc}</p>
                      </div>
                    </div>
                  ))}
                </section>
              </motion.div>
            ) : (
              <motion.div
                key="tool-view"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="max-w-6xl mx-auto"
              >
                {renderTool()}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
