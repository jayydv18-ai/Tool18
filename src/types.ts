export type ToolId = 'resume' | 'pan-resize' | 'sig-resize' | 'id-card' | 'whatsapp-print' | 'file-converter';

export interface Tool {
  id: ToolId;
  title: string;
  description: string;
  icon: string;
  category: string;
}

export interface ResumeData {
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    summary: string;
    photo?: string;
  };
  education: Array<{
    school: string;
    degree: string;
    year: string;
  }>;
  experience: Array<{
    company: string;
    position: string;
    duration: string;
    description: string;
  }>;
  skills: string[];
}

export interface IDCardData {
  name: string;
  fatherName: string;
  dob: string;
  idNumber: string;
  address: string;
  photo?: string;
  logo?: string;
  signature?: string;
}
