import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  Download, 
  Plus, 
  Trash2, 
  User, 
  GraduationCap, 
  Briefcase, 
  Wrench,
  Layout,
  Eye,
  FileText,
  ChevronUp,
  ChevronDown,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { ResumeData } from '../../types';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import StepIndicator from '../StepIndicator';
import FAQSection from '../FAQSection';
import toast from 'react-hot-toast';

interface ResumeMakerProps {
  onBack: () => void;
}

const STEPS = [
  { id: 1, name: 'Details' },
  { id: 2, name: 'Preview' },
];

const FAQS = [
  {
    question: "Which resume template should I choose?",
    answer: "Modern is great for creative or tech roles. Classic is best for government or traditional corporate jobs. Professional is a balanced choice for most industries."
  },
  {
    question: "Can I add more than one experience or education?",
    answer: "Yes! Use the '+' button at the top right of each section to add as many entries as you need."
  },
  {
    question: "How do I reorder my experience?",
    answer: "Use the up and down arrows on each entry to change its position in your resume."
  }
];

const INITIAL_DATA: ResumeData = {
  personalInfo: {
    fullName: 'John Doe',
    email: 'john@example.com',
    phone: '+91 9876543210',
    address: 'New Delhi, India',
    summary: 'Professional and dedicated individual with experience in customer service and data management.',
  },
  education: [
    { school: 'Delhi University', degree: 'Bachelor of Arts', year: '2018 - 2021' }
  ],
  experience: [
    { company: 'Tech Solutions', position: 'Service Operator', duration: '2021 - Present', description: 'Handling customer queries and managing data entry.' }
  ],
  skills: ['Data Entry', 'Microsoft Office', 'Communication', 'Tally']
};

export default function ResumeMaker({ onBack }: ResumeMakerProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [data, setData] = useState<ResumeData>(INITIAL_DATA);
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const [template, setTemplate] = useState<'classic' | 'modern' | 'professional'>('modern');
  const previewRef = useRef<HTMLDivElement>(null);

  const handlePersonalInfoChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setData(prev => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [name]: value }
    }));
  };

  const addEducation = () => {
    setData(prev => ({
      ...prev,
      education: [...prev.education, { school: '', degree: '', year: '' }]
    }));
    toast.success("Education section added");
  };

  const removeEducation = (index: number) => {
    setData(prev => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index)
    }));
  };

  const moveEducation = (index: number, direction: 'up' | 'down') => {
    const newEdu = [...data.education];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newEdu.length) return;
    [newEdu[index], newEdu[targetIndex]] = [newEdu[targetIndex], newEdu[index]];
    setData(prev => ({ ...prev, education: newEdu }));
  };

  const updateEducation = (index: number, field: string, value: string) => {
    setData(prev => ({
      ...prev,
      education: prev.education.map((edu, i) => i === index ? { ...edu, [field]: value } : edu)
    }));
  };

  const addExperience = () => {
    setData(prev => ({
      ...prev,
      experience: [...prev.experience, { company: '', position: '', duration: '', description: '' }]
    }));
    toast.success("Experience section added");
  };

  const removeExperience = (index: number) => {
    setData(prev => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index)
    }));
  };

  const moveExperience = (index: number, direction: 'up' | 'down') => {
    const newExp = [...data.experience];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newExp.length) return;
    [newExp[index], newExp[targetIndex]] = [newExp[targetIndex], newExp[index]];
    setData(prev => ({ ...prev, experience: newExp }));
  };

  const updateExperience = (index: number, field: string, value: string) => {
    setData(prev => ({
      ...prev,
      experience: prev.experience.map((exp, i) => i === index ? { ...exp, [field]: value } : exp)
    }));
  };

  const addSkill = () => {
    setData(prev => ({ ...prev, skills: [...prev.skills, ''] }));
  };

  const updateSkill = (index: number, value: string) => {
    setData(prev => ({
      ...prev,
      skills: prev.skills.map((s, i) => i === index ? value : s)
    }));
  };

  const removeSkill = (index: number) => {
    setData(prev => ({ ...prev, skills: prev.skills.filter((_, i) => i !== index) }));
  };

  const downloadPDF = async () => {
    if (!previewRef.current) return;
    toast.loading("Generating PDF...", { id: 'download' });
    
    try {
      const canvas = await html2canvas(previewRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`resume-${data.personalInfo.fullName.replace(/\s+/g, '-').toLowerCase()}.pdf`);
      toast.success("Resume downloaded!", { id: 'download' });
    } catch (error) {
      toast.error("Failed to generate PDF", { id: 'download' });
    }
  };

  const reset = () => {
    setData(INITIAL_DATA);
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
            <h2 className="text-3xl font-bold">Resume / CV Maker</h2>
            <p className="text-elegant-text-dim">Create professional resumes in minutes</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={reset}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-red-500/10 text-elegant-text-dim hover:text-red-400 rounded-xl transition-all border border-elegant-border"
          >
            <RefreshCw className="w-4 h-4" />
            Reset
          </button>
          <div className="flex items-center gap-2 glass p-1 rounded-2xl">
            <button 
              onClick={() => { setActiveTab('edit'); setCurrentStep(1); }}
              className={cn(
                "px-6 py-2 rounded-xl font-bold transition-all flex items-center gap-2 text-sm",
                activeTab === 'edit' ? "bg-elegant-primary text-white shadow-lg" : "text-elegant-text-dim hover:bg-white/5"
              )}
            >
              <Layout className="w-4 h-4" /> Edit
            </button>
            <button 
              onClick={() => { setActiveTab('preview'); setCurrentStep(2); }}
              className={cn(
                "px-6 py-2 rounded-xl font-bold transition-all flex items-center gap-2 text-sm",
                activeTab === 'preview' ? "bg-elegant-primary text-white shadow-lg" : "text-elegant-text-dim hover:bg-white/5"
              )}
            >
              <Eye className="w-4 h-4" /> Preview
            </button>
          </div>
        </div>
      </div>

      <StepIndicator steps={STEPS} currentStep={currentStep} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form Section */}
        <div className={cn(
          "lg:col-span-7 space-y-8",
          activeTab === 'preview' && "hidden lg:block"
        )}>
          {/* Personal Info */}
          <section className="glass p-8 rounded-[40px] space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-elegant-primary/10 flex items-center justify-center text-elegant-primary">
                <User className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-bold">Personal Information</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest">Full Name</label>
                <input 
                  type="text" name="fullName" value={data.personalInfo.fullName} onChange={handlePersonalInfoChange}
                  className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 focus:ring-2 focus:ring-elegant-primary outline-none transition-all"
                  placeholder="John Doe"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest">Email</label>
                <input 
                  type="email" name="email" value={data.personalInfo.email} onChange={handlePersonalInfoChange}
                  className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 focus:ring-2 focus:ring-elegant-primary outline-none transition-all"
                  placeholder="john@example.com"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest">Phone</label>
                <input 
                  type="text" name="phone" value={data.personalInfo.phone} onChange={handlePersonalInfoChange}
                  className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 focus:ring-2 focus:ring-elegant-primary outline-none transition-all"
                  placeholder="+91 9876543210"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest">Address</label>
                <input 
                  type="text" name="address" value={data.personalInfo.address} onChange={handlePersonalInfoChange}
                  className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 focus:ring-2 focus:ring-elegant-primary outline-none transition-all"
                  placeholder="City, State, Country"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-elegant-text-dim uppercase tracking-widest">Summary</label>
              <textarea 
                name="summary" value={data.personalInfo.summary} onChange={handlePersonalInfoChange} rows={3}
                className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 focus:ring-2 focus:ring-elegant-primary outline-none resize-none transition-all"
                placeholder="Briefly describe your professional background"
              />
            </div>
          </section>

          {/* Education */}
          <section className="glass p-8 rounded-[40px] space-y-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-elegant-primary/10 flex items-center justify-center text-elegant-primary">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold">Education</h3>
              </div>
              <button onClick={addEducation} className="flex items-center gap-2 px-4 py-2 bg-elegant-primary/10 text-elegant-primary rounded-xl hover:bg-elegant-primary/20 transition-all font-bold text-sm">
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>
            <div className="space-y-4">
              {data.education.map((edu, index) => (
                <div key={index} className="p-6 rounded-3xl border border-elegant-border bg-white/5 space-y-4 relative group animate-in fade-in slide-in-from-left-4">
                  <div className="absolute top-4 right-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => moveEducation(index, 'up')} className="p-2 text-elegant-text-dim hover:text-elegant-primary transition-colors"><ChevronUp className="w-4 h-4" /></button>
                    <button onClick={() => moveEducation(index, 'down')} className="p-2 text-elegant-text-dim hover:text-elegant-primary transition-colors"><ChevronDown className="w-4 h-4" /></button>
                    <button onClick={() => removeEducation(index)} className="p-2 text-elegant-text-dim hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input 
                      placeholder="School / University" value={edu.school} onChange={(e) => updateEducation(index, 'school', e.target.value)}
                      className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 outline-none focus:ring-2 focus:ring-elegant-primary transition-all"
                    />
                    <input 
                      placeholder="Degree / Course" value={edu.degree} onChange={(e) => updateEducation(index, 'degree', e.target.value)}
                      className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 outline-none focus:ring-2 focus:ring-elegant-primary transition-all"
                    />
                    <input 
                      placeholder="Year (e.g. 2018 - 2021)" value={edu.year} onChange={(e) => updateEducation(index, 'year', e.target.value)}
                      className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 outline-none focus:ring-2 focus:ring-elegant-primary transition-all"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Experience */}
          <section className="glass p-8 rounded-[40px] space-y-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-elegant-primary/10 flex items-center justify-center text-elegant-primary">
                  <Briefcase className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold">Experience</h3>
              </div>
              <button onClick={addExperience} className="flex items-center gap-2 px-4 py-2 bg-elegant-primary/10 text-elegant-primary rounded-xl hover:bg-elegant-primary/20 transition-all font-bold text-sm">
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>
            <div className="space-y-4">
              {data.experience.map((exp, index) => (
                <div key={index} className="p-6 rounded-3xl border border-elegant-border bg-white/5 space-y-4 relative group animate-in fade-in slide-in-from-left-4">
                  <div className="absolute top-4 right-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => moveExperience(index, 'up')} className="p-2 text-elegant-text-dim hover:text-elegant-primary transition-colors"><ChevronUp className="w-4 h-4" /></button>
                    <button onClick={() => moveExperience(index, 'down')} className="p-2 text-elegant-text-dim hover:text-elegant-primary transition-colors"><ChevronDown className="w-4 h-4" /></button>
                    <button onClick={() => removeExperience(index)} className="p-2 text-elegant-text-dim hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input 
                      placeholder="Company Name" value={exp.company} onChange={(e) => updateExperience(index, 'company', e.target.value)}
                      className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 outline-none focus:ring-2 focus:ring-elegant-primary transition-all"
                    />
                    <input 
                      placeholder="Position" value={exp.position} onChange={(e) => updateExperience(index, 'position', e.target.value)}
                      className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 outline-none focus:ring-2 focus:ring-elegant-primary transition-all"
                    />
                    <input 
                      placeholder="Duration" value={exp.duration} onChange={(e) => updateExperience(index, 'duration', e.target.value)}
                      className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 outline-none focus:ring-2 focus:ring-elegant-primary transition-all"
                    />
                  </div>
                  <textarea 
                    placeholder="Description" value={exp.description} onChange={(e) => updateExperience(index, 'description', e.target.value)} rows={2}
                    className="w-full p-4 rounded-2xl border border-elegant-border bg-white/5 outline-none resize-none focus:ring-2 focus:ring-elegant-primary transition-all"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Skills */}
          <section className="glass p-8 rounded-[40px] space-y-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-elegant-primary/10 flex items-center justify-center text-elegant-primary">
                  <Wrench className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold">Skills</h3>
              </div>
              <button onClick={addSkill} className="flex items-center gap-2 px-4 py-2 bg-elegant-primary/10 text-elegant-primary rounded-xl hover:bg-elegant-primary/20 transition-all font-bold text-sm">
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {data.skills.map((skill, index) => (
                <div key={index} className="flex items-center gap-2 animate-in fade-in zoom-in-95">
                  <input 
                    value={skill} onChange={(e) => updateSkill(index, e.target.value)}
                    placeholder="Skill"
                    className="w-full p-3 rounded-xl border border-elegant-border bg-white/5 outline-none focus:ring-2 focus:ring-elegant-primary transition-all text-sm"
                  />
                  <button onClick={() => removeSkill(index)} className="text-elegant-text-dim hover:text-red-500 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Preview Section */}
        <div className={cn(
          "lg:col-span-5 space-y-6",
          activeTab === 'edit' && "hidden lg:block"
        )}>
          <div className="sticky top-24 space-y-6">
            <div className="glass p-4 rounded-3xl flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-elegant-text-dim uppercase tracking-widest">Select Template</label>
                <button 
                  onClick={downloadPDF}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all shadow-lg shadow-emerald-500/20 font-bold text-sm"
                >
                  <Download className="w-4 h-4" /> Download
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['modern', 'classic', 'professional'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTemplate(t)}
                    className={cn(
                      "px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all border",
                      template === t ? "border-elegant-primary bg-elegant-primary/10 text-white" : "border-elegant-border text-elegant-text-dim hover:bg-white/5"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Resume Preview Paper */}
            <div className="bg-white/5 p-4 rounded-[40px] overflow-auto max-h-[700px] shadow-inner border border-elegant-border scrollbar-hide">
              <div style={{ transform: 'scale(0.7)', transformOrigin: 'top center', marginBottom: '-30%' }}>
                <div 
                  ref={previewRef}
                  className={cn(
                    "bg-white text-slate-900 shadow-2xl mx-auto min-h-[842px] w-[595px] p-12 transition-all duration-500",
                    template === 'modern' && "font-sans",
                    template === 'classic' && "font-serif",
                    template === 'professional' && "font-sans border-t-[12px] border-elegant-primary"
                  )}
                >
                {/* Modern Template */}
                {template === 'modern' && (
                  <div className="space-y-8">
                    <div className="border-b-2 border-slate-100 pb-8">
                      <h1 className="text-4xl font-black uppercase tracking-tight text-indigo-600">{data.personalInfo.fullName}</h1>
                      <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-500 font-medium">
                        <span>{data.personalInfo.email}</span>
                        <span>•</span>
                        <span>{data.personalInfo.phone}</span>
                        <span>•</span>
                        <span>{data.personalInfo.address}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-8">
                      <div className="col-span-8 space-y-8">
                        <section className="space-y-4">
                          <h2 className="text-lg font-bold uppercase tracking-widest text-slate-400">Profile</h2>
                          <p className="text-slate-600 leading-relaxed">{data.personalInfo.summary}</p>
                        </section>

                        <section className="space-y-6">
                          <h2 className="text-lg font-bold uppercase tracking-widest text-slate-400">Experience</h2>
                          {data.experience.map((exp, i) => (
                            <div key={i} className="space-y-2">
                              <div className="flex justify-between items-baseline">
                                <h3 className="font-bold text-lg">{exp.position}</h3>
                                <span className="text-sm text-slate-400">{exp.duration}</span>
                              </div>
                              <p className="text-indigo-600 font-bold text-sm">{exp.company}</p>
                              <p className="text-slate-600 text-sm leading-relaxed">{exp.description}</p>
                            </div>
                          ))}
                        </section>

                        <section className="space-y-6">
                          <h2 className="text-lg font-bold uppercase tracking-widest text-slate-400">Education</h2>
                          {data.education.map((edu, i) => (
                            <div key={i} className="space-y-1">
                              <div className="flex justify-between items-baseline">
                                <h3 className="font-bold">{edu.school}</h3>
                                <span className="text-sm text-slate-400">{edu.year}</span>
                              </div>
                              <p className="text-slate-600 text-sm">{edu.degree}</p>
                            </div>
                          ))}
                        </section>
                      </div>

                      <div className="col-span-4 space-y-8">
                        <section className="space-y-4">
                          <h2 className="text-lg font-bold uppercase tracking-widest text-slate-400">Skills</h2>
                          <div className="flex flex-wrap gap-2">
                            {data.skills.map((skill, i) => (
                              <span key={i} className="px-3 py-1 bg-slate-100 text-slate-700 rounded-md text-xs font-bold">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </section>
                      </div>
                    </div>
                  </div>
                )}

                {/* Classic Template */}
                {template === 'classic' && (
                  <div className="space-y-6 text-center">
                    <div className="border-b border-slate-300 pb-4">
                      <h1 className="text-3xl font-bold">{data.personalInfo.fullName}</h1>
                      <p className="text-sm mt-2">{data.personalInfo.address} | {data.personalInfo.phone} | {data.personalInfo.email}</p>
                    </div>
                    
                    <div className="text-left space-y-6">
                      <section>
                        <h2 className="text-lg font-bold border-b border-slate-200 mb-2 uppercase">Summary</h2>
                        <p className="text-sm italic">{data.personalInfo.summary}</p>
                      </section>

                      <section>
                        <h2 className="text-lg font-bold border-b border-slate-200 mb-3 uppercase">Experience</h2>
                        {data.experience.map((exp, i) => (
                          <div key={i} className="mb-4">
                            <div className="flex justify-between font-bold">
                              <span>{exp.company}</span>
                              <span>{exp.duration}</span>
                            </div>
                            <div className="italic text-sm mb-1">{exp.position}</div>
                            <p className="text-sm">{exp.description}</p>
                          </div>
                        ))}
                      </section>

                      <section>
                        <h2 className="text-lg font-bold border-b border-slate-200 mb-3 uppercase">Education</h2>
                        {data.education.map((edu, i) => (
                          <div key={i} className="mb-2">
                            <div className="flex justify-between font-bold">
                              <span>{edu.school}</span>
                              <span>{edu.year}</span>
                            </div>
                            <p className="text-sm">{edu.degree}</p>
                          </div>
                        ))}
                      </section>

                      <section>
                        <h2 className="text-lg font-bold border-b border-slate-200 mb-2 uppercase">Skills</h2>
                        <p className="text-sm">{data.skills.join(', ')}</p>
                      </section>
                    </div>
                  </div>
                )}

                {/* Professional Template */}
                {template === 'professional' && (
                  <div className="space-y-8">
                    <div className="flex justify-between items-start">
                      <div>
                        <h1 className="text-4xl font-bold text-slate-800">{data.personalInfo.fullName}</h1>
                        <p className="text-indigo-600 font-bold mt-1">Professional Resume</p>
                      </div>
                      <div className="text-right text-sm text-slate-500">
                        <p>{data.personalInfo.email}</p>
                        <p>{data.personalInfo.phone}</p>
                        <p>{data.personalInfo.address}</p>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-6 rounded-xl">
                      <p className="text-slate-700 leading-relaxed italic">"{data.personalInfo.summary}"</p>
                    </div>

                    <div className="space-y-8">
                      <section>
                        <h2 className="text-xl font-bold text-slate-800 border-l-4 border-indigo-600 pl-4 mb-4">Work Experience</h2>
                        {data.experience.map((exp, i) => (
                          <div key={i} className="mb-6 ml-5 relative">
                            <div className="absolute -left-[22px] top-2 w-3 h-3 bg-indigo-600 rounded-full"></div>
                            <div className="flex justify-between items-baseline">
                              <h3 className="font-bold text-lg">{exp.position}</h3>
                              <span className="text-sm font-bold text-indigo-600">{exp.duration}</span>
                            </div>
                            <p className="font-medium text-slate-500 mb-2">{exp.company}</p>
                            <p className="text-slate-600 text-sm">{exp.description}</p>
                          </div>
                        ))}
                      </section>

                      <div className="grid grid-cols-2 gap-8">
                        <section>
                          <h2 className="text-xl font-bold text-slate-800 border-l-4 border-indigo-600 pl-4 mb-4">Education</h2>
                          {data.education.map((edu, i) => (
                            <div key={i} className="mb-4">
                              <h3 className="font-bold">{edu.school}</h3>
                              <p className="text-sm text-slate-600">{edu.degree}</p>
                              <p className="text-xs font-bold text-indigo-600 mt-1">{edu.year}</p>
                            </div>
                          ))}
                        </section>
                        <section>
                          <h2 className="text-xl font-bold text-slate-800 border-l-4 border-indigo-600 pl-4 mb-4">Expertise</h2>
                          <div className="grid grid-cols-1 gap-2">
                            {data.skills.map((skill, i) => (
                              <div key={i} className="flex items-center gap-2 text-sm text-slate-700">
                                <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full"></div>
                                {skill}
                              </div>
                            ))}
                          </div>
                        </section>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <FAQSection faqs={FAQS} />
    </div>
  );
}
