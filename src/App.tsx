import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  FileText, 
  Github, 
  Code2, 
  MessageSquare, 
  Trophy, 
  ChevronRight, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  ArrowRight,
  Zap,
  Target,
  BarChart3,
  Calendar,
  BookOpen,
  ShieldAlert
} from 'lucide-react';
import { 
  Radar, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import Markdown from 'react-markdown';
import * as pdfjs from 'pdfjs-dist';
import { cn } from './lib/utils';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
import { 
  analyzeResume, 
  analyzeGitHub, 
  generateDSAQuestions, 
  evaluateDSA,
  generateInterviewQuestions, 
  evaluateInterview, 
  generateFinalReport,
  ResumeAnalysis,
  GitHubAnalysis,
  DSAQuestion,
  DSAEvaluation,
  InterviewQuestion,
  FinalReport
} from './services/geminiService';

type Step = 'landing' | 'resume' | 'github' | 'dsa' | 'interview' | 'summary' | 'results';

export default function App() {
  const [currentStep, setCurrentStep] = useState<Step>('landing');
  const [isLoading, setIsLoading] = useState(false);
  
  // Data State
  const [resumeText, setResumeText] = useState('');
  const [resumeAnalysis, setResumeAnalysis] = useState<ResumeAnalysis | null>(null);
  const [showResumeReport, setShowResumeReport] = useState(false);
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);
  
  const [githubData, setGithubData] = useState({ link: '', repos: 0, languages: '', bestProject: '' });
  const [githubAnalysis, setGithubAnalysis] = useState<GitHubAnalysis | null>(null);
  const [showGithubReport, setShowGithubReport] = useState(false);
  
  const [dsaQuestions, setDsaQuestions] = useState<DSAQuestion[]>([]);
  const [dsaAnswers, setDsaAnswers] = useState<Record<number, string>>({});
  const [dsaScore, setDsaScore] = useState(0);
  const [currentDSAIndex, setCurrentDSAIndex] = useState(0);
  const [dsaFeedback, setDsaFeedback] = useState<DSAEvaluation | null>(null);
  const [showDSAReport, setShowDSAReport] = useState(false);
  
  const [interviewQuestions, setInterviewQuestions] = useState<InterviewQuestion[]>([]);
  const [interviewAnswers, setInterviewAnswers] = useState<string[]>([]);
  const [interviewScore, setInterviewScore] = useState(0);
  const [interviewFeedback, setInterviewFeedback] = useState<string | null>(null);
  
  const [finalReport, setFinalReport] = useState<FinalReport | null>(null);

  const startAnalysis = () => setCurrentStep('resume');

  const extractTextFromPdf = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(' ');
      fullText += pageText + '\n';
    }
    
    return fullText;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.type !== 'application/pdf') return;
    
    setIsExtractingPdf(true);
    try {
      const text = await extractTextFromPdf(file);
      setResumeText(text);
    } catch (error) {
      console.error('Error extracting PDF text:', error);
      alert('Failed to extract text from PDF. Please try pasting the text instead.');
    } finally {
      setIsExtractingPdf(false);
    }
  };

  const handleResumeSubmit = async () => {
    if (!resumeText.trim()) return;
    setIsLoading(true);
    try {
      const analysis = await analyzeResume(resumeText);
      setResumeAnalysis(analysis);
      setShowResumeReport(true);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const proceedToGithub = () => {
    setCurrentStep('github');
  };

  const handleGithubSubmit = async () => {
    if (!githubData.link) return;
    setIsLoading(true);
    try {
      const analysis = await analyzeGitHub({
        link: githubData.link,
        repos: githubData.repos,
        languages: githubData.languages,
        bestProjectDescription: githubData.bestProject
      });
      setGithubAnalysis(analysis);
      setShowGithubReport(true);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const proceedToDSA = async () => {
    setIsLoading(true);
    try {
      const questions = await generateDSAQuestions(resumeAnalysis?.resumeStrengthScore || 0);
      setDsaQuestions(questions);
      setCurrentStep('dsa');
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDSASubmit = async () => {
    setIsLoading(true);
    try {
      const qa = dsaQuestions.map(q => ({ question: q.question, answer: dsaAnswers[q.id] || '' }));
      const feedback = await evaluateDSA(qa);
      setDsaFeedback(feedback);
      setDsaScore(feedback.score);
      setShowDSAReport(true);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const proceedToInterview = async () => {
    setIsLoading(true);
    try {
      const questions = await generateInterviewQuestions(resumeAnalysis?.summary || '');
      setInterviewQuestions(questions);
      setCurrentStep('interview');
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInterviewSubmit = async () => {
    setIsLoading(true);
    try {
      const qa = interviewQuestions.map((q, i) => ({ question: q.question, answer: interviewAnswers[i] }));
      const feedback = await evaluateInterview(qa);
      setInterviewScore(feedback.score);
      setInterviewFeedback(feedback.feedback);
      setCurrentStep('summary');
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateFinalReport = async () => {
    setIsLoading(true);
    try {
      const report = await generateFinalReport({
        resume: resumeAnalysis!,
        github: githubAnalysis,
        dsaScore,
        interview: { score: interviewScore, feedback: interviewFeedback || '' }
      });
      setFinalReport(report);
      setCurrentStep('results');
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const getCategoryStyles = (category: string) => {
    switch (category) {
      case 'Highly Competitive':
        return { color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', stroke: 'text-emerald-500' };
      case 'Placement Ready':
        return { color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20', stroke: 'text-blue-500' };
      case 'Developing':
        return { color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20', stroke: 'text-amber-500' };
      case 'Early Stage':
      default:
        return { color: 'text-red-500', bg: 'bg-red-500/10', border: 'border-red-500/20', stroke: 'text-red-500' };
    }
  };

  const categoryStyles = finalReport ? getCategoryStyles(finalReport.category) : null;

  return (
    <div className="min-h-screen flex bg-bg-dark selection:bg-brand-primary/20 selection:text-brand-primary">
      <div className="noise-overlay" />
      <div className="fixed inset-0 bg-grid pointer-events-none" />
      
      {/* Sidebar */}
      {currentStep !== 'landing' && (
        <aside className="w-72 border-r border-zinc-800/50 bg-zinc-950/50 backdrop-blur-2xl flex flex-col p-8 hidden lg:flex z-20">
          <div className="flex items-center gap-3 mb-16 group cursor-pointer" onClick={() => setCurrentStep('landing')}>
            <div className="w-11 h-11 bg-brand-primary rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.2)] group-hover:scale-110 transition-transform duration-500">
              <Zap className="text-zinc-950 w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-xl tracking-tighter text-white leading-none">SkillTwin</h1>
              <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold mt-1">AI Intelligence</p>
            </div>
          </div>
          
          <nav className="space-y-1.5 flex-1">
            <SidebarItem icon={<FileText size={18} />} label="Resume Analysis" active={currentStep === 'resume'} completed={!!resumeAnalysis} />
            <SidebarItem icon={<Github size={18} />} label="GitHub Insights" active={currentStep === 'github'} completed={!!githubAnalysis} />
            <SidebarItem icon={<Code2 size={18} />} label="DSA Assessment" active={currentStep === 'dsa'} completed={dsaQuestions.length > 0 && currentStep !== 'dsa'} />
            <SidebarItem icon={<MessageSquare size={18} />} label="Interview Sim" active={currentStep === 'interview'} completed={!!interviewFeedback} />
            <SidebarItem icon={<Trophy size={18} />} label="Final Results" active={currentStep === 'summary' || currentStep === 'results'} completed={!!finalReport} />
          </nav>
          
          <div className="mt-auto pt-8 border-t border-zinc-800/50">
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800/50">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary to-emerald-400 p-[2px]">
                <div className="w-full h-full rounded-full bg-zinc-900 flex items-center justify-center overflow-hidden">
                  <div className="w-full h-full bg-brand-primary/20 animate-pulse" />
                </div>
              </div>
              <div className="text-xs">
                <p className="text-zinc-100 font-semibold">Digital Twin</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-pulse" />
                  <p className="text-zinc-500 font-medium">System Active</p>
                </div>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative z-10">
        <AnimatePresence mode="wait">
          {currentStep === 'landing' && (
            <motion.section 
              key="landing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="min-h-screen flex flex-col items-center pt-32 pb-20 p-8 text-center max-w-7xl mx-auto"
            >
              {/* Glowing Badge */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mb-8 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-emerald-500/5 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-[0.4em] shadow-[0_0_20px_rgba(16,185,129,0.1)]"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,1)]" />
                <span>AI-Powered Career Intelligence Engine</span>
              </motion.div>
              
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-6xl md:text-8xl lg:text-[110px] font-black text-white mb-10 tracking-[-0.04em] leading-[0.88] max-w-5xl"
              >
                Build Your AI <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-400 to-teal-500 drop-shadow-[0_0_30px_rgba(16,185,129,0.2)]">Career Twin.</span> <br />
                <span className="text-zinc-400">Measure. Analyze. Dominate.</span>
              </motion.h1>
              
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-xl md:text-2xl text-zinc-500 mb-16 max-w-3xl leading-relaxed font-medium"
              >
                The industry's first high-fidelity neural simulation engine designed to quantify your professional DNA and accelerate placement readiness through deep algorithmic analysis.
              </motion.p>
              
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5, type: "spring", stiffness: 100 }}
                className="flex flex-col sm:flex-row gap-6 mb-32"
              >
                <button onClick={startAnalysis} className="btn-primary flex items-center gap-4 text-xl px-12 py-5 group">
                  Generate My SkillTwin <ArrowRight size={24} className="group-hover:translate-x-1 transition-transform" />
                </button>
                <button className="btn-secondary text-xl px-12 py-5 bg-black/40 border-zinc-800/50 hover:border-emerald-500/30 transition-all">
                  View Technical Specs
                </button>
              </motion.div>

              {/* Visual Preview Section */}
              <motion.div 
                initial={{ opacity: 0, y: 60 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="w-full max-w-6xl mx-auto mb-40"
              >
                <div className="glass-card p-1 bg-gradient-to-br from-zinc-800/50 via-zinc-900/50 to-zinc-800/50 rounded-[32px] overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.5)]">
                  <div className="bg-black/80 rounded-[31px] p-12 lg:p-20 flex flex-col lg:flex-row items-center gap-20">
                    {/* Left: Score Circle */}
                    <div className="flex-shrink-0 relative group">
                      <div className="absolute inset-0 bg-emerald-500/10 rounded-full blur-[60px] group-hover:bg-emerald-500/20 transition-all duration-1000" />
                      <div className="relative w-64 h-64 rounded-full border-[12px] border-zinc-900 flex flex-col items-center justify-center shadow-inner">
                        <svg className="absolute inset-0 w-full h-full -rotate-90">
                          <circle
                            cx="128"
                            cy="128"
                            r="116"
                            fill="transparent"
                            stroke="#18181b"
                            strokeWidth="12"
                          />
                          <motion.circle
                            cx="128"
                            cy="128"
                            r="116"
                            fill="transparent"
                            stroke="url(#previewGradient)"
                            strokeWidth="12"
                            strokeDasharray="728.8"
                            initial={{ strokeDashoffset: 728.8 }}
                            whileInView={{ strokeDashoffset: 728.8 * (1 - 0.84) }}
                            viewport={{ once: true }}
                            transition={{ duration: 2, delay: 0.5, ease: "circOut" }}
                            strokeLinecap="round"
                          />
                          <defs>
                            <linearGradient id="previewGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor="#10b981" />
                              <stop offset="100%" stopColor="#06b6d4" />
                            </linearGradient>
                          </defs>
                        </svg>
                        <div className="text-center z-10">
                          <span className="text-6xl font-black text-white tracking-tighter">84<span className="text-3xl text-zinc-500">%</span></span>
                          <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-[0.3em] mt-2">Readiness Index</p>
                        </div>
                      </div>
                    </div>

                    {/* Middle: Radar Preview */}
                    <div className="flex-1 w-full max-w-md h-64 relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={[
                          { subject: 'DSA', A: 85 },
                          { subject: 'Backend', A: 92 },
                          { subject: 'Frontend', A: 78 },
                          { subject: 'AI/ML', A: 65 },
                          { subject: 'System Design', A: 72 },
                          { subject: 'Communication', A: 88 },
                        ]}>
                          <PolarGrid stroke="#18181b" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: '#52525b', fontSize: 10, fontWeight: 700 }} />
                          <Radar
                            name="SkillTwin"
                            dataKey="A"
                            stroke="#10b981"
                            strokeWidth={2}
                            fill="#10b981"
                            fillOpacity={0.15}
                          />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Right: Insight Text */}
                    <div className="lg:w-80 text-left space-y-6">
                      <div className="space-y-2">
                        <div className="w-12 h-1 bg-emerald-500 rounded-full" />
                        <h5 className="text-xl font-bold text-white tracking-tight">Intelligence Insight</h5>
                      </div>
                      <p className="text-zinc-500 text-sm leading-relaxed font-medium">
                        "Your profile exhibits high-tier backend proficiency with a competitive edge in algorithmic reasoning. Immediate focus on AI/ML integration will elevate you to the top 1% of candidates."
                      </p>
                      <div className="flex items-center gap-3 text-[10px] font-black text-zinc-700 uppercase tracking-widest">
                        <span>Analysis Confidence: 98.4%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
              
              <motion.div 
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full"
              >
                <FeatureCard icon={<BarChart3 />} title="Neural Extraction" desc="Proprietary NLP models that map your technical DNA from raw data sources." />
                <FeatureCard icon={<Target />} title="Algorithmic Mapping" desc="Adaptive DSA simulations that measure problem-solving depth and efficiency." />
                <FeatureCard icon={<MessageSquare />} title="Behavioral Simulation" desc="Real-time conversational AI that simulates high-stakes technical interviews." />
              </motion.div>
            </motion.section>
          )}

          {currentStep === 'resume' && (
            <motion.section 
              key="resume"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-4xl mx-auto p-8 lg:p-20"
            >
              {!showResumeReport ? (
                <>
                  <div className="mb-12">
                    <h2 className="text-4xl font-bold text-white mb-3 tracking-tight">Resume Intelligence</h2>
                    <p className="text-zinc-500 text-lg font-medium">Upload your PDF resume or paste the raw text. Our engine will extract your technical DNA.</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="glass-card p-8 bg-zinc-950/50 border-dashed border-zinc-800 hover:border-brand-primary/30 transition-all group relative overflow-hidden">
                      <input 
                        type="file" 
                        accept=".pdf" 
                        onChange={handleFileUpload}
                        className="absolute inset-0 opacity-0 cursor-pointer z-10"
                      />
                      <div className="flex flex-col items-center justify-center text-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-brand-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                          {isExtractingPdf ? <Loader2 className="animate-spin text-brand-primary" size={24} /> : <FileText className="text-brand-primary" size={24} />}
                        </div>
                        <div>
                          <p className="text-zinc-100 font-bold">Upload PDF Resume</p>
                          <p className="text-zinc-500 text-xs mt-1">Drag and drop or click to browse</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="glass-card p-8 bg-zinc-950/50 flex flex-col items-center justify-center text-center gap-4 opacity-50">
                      <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center">
                        <Zap className="text-zinc-500" size={24} />
                      </div>
                      <div>
                        <p className="text-zinc-400 font-bold italic">AI Auto-Extraction</p>
                        <p className="text-zinc-600 text-xs mt-1">Coming soon for DOCX/Images</p>
                      </div>
                    </div>
                  </div>

                  <div className="glass-card p-1 bg-gradient-to-b from-zinc-800/50 to-transparent mb-10">
                    <div className="bg-zinc-950 rounded-[14px] p-8">
                      <div className="flex items-center justify-between mb-4">
                        <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Resume Content</label>
                        {resumeText && (
                          <button 
                            onClick={() => setResumeText('')}
                            className="text-xs font-bold text-zinc-600 hover:text-zinc-400 transition-colors"
                          >
                            Clear Text
                          </button>
                        )}
                      </div>
                      <textarea 
                        className="w-full h-80 bg-transparent border-none focus:ring-0 text-zinc-300 resize-none font-mono text-sm leading-relaxed placeholder:text-zinc-700"
                        placeholder="Paste your resume content here or upload a PDF above..."
                        value={resumeText}
                        onChange={(e) => setResumeText(e.target.value)}
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2 text-zinc-600 text-sm">
                      <div className="w-2 h-2 rounded-full bg-zinc-800" />
                      <span>Privacy protected. Data processed in-memory.</span>
                    </div>
                    <button 
                      onClick={handleResumeSubmit} 
                      disabled={isLoading || !resumeText.trim()}
                      className="btn-primary flex items-center gap-3 px-8"
                    >
                      {isLoading ? <Loader2 className="animate-spin" size={20} /> : <>Analyze Resume <ChevronRight size={20} /></>}
                    </button>
                  </div>
                </>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-8"
                >
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h2 className="text-4xl font-bold text-white mb-2 tracking-tight">Resume Intelligence Report</h2>
                      <p className="text-zinc-500 font-medium">NLP-driven extraction of your professional DNA.</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Resume Strength</span>
                        <div className="text-3xl font-mono font-bold text-emerald-400 flex items-baseline">
                          <AnimatedNumber value={resumeAnalysis?.resumeStrengthScore || 0} />
                          <span className="text-sm ml-0.5 text-emerald-600">%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="glass-card p-8 bg-zinc-950/50 mb-8 overflow-hidden relative border-zinc-800/50">
                    <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Resume Strength Score</span>
                      <span className="text-sm font-mono font-bold text-white">{resumeAnalysis?.resumeStrengthScore}/100</span>
                    </div>
                    <div className="h-4 w-full bg-zinc-900/50 rounded-full overflow-hidden border border-zinc-800/50 p-1">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${resumeAnalysis?.resumeStrengthScore}%` }}
                        transition={{ duration: 1.5, ease: [0.34, 1.56, 0.64, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-400 shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="glass-card p-6 bg-zinc-950/50 flex flex-col items-center justify-center text-center border-zinc-800/30 hover:border-zinc-700/50 transition-colors">
                      <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3">Project Complexity</h3>
                      <p className="text-lg font-bold text-white tracking-tight">{resumeAnalysis?.projectComplexity}</p>
                    </div>
                    <div className="glass-card p-6 bg-zinc-950/50 flex flex-col items-center justify-center text-center border-zinc-800/30 hover:border-zinc-700/50 transition-colors">
                      <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3">Backend Exposure</h3>
                      <div className="flex items-center gap-2">
                        <div className={cn("w-2 h-2 rounded-full", resumeAnalysis?.backendSystemDesignExposure ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" : "bg-zinc-700")} />
                        <p className="text-lg font-bold text-white tracking-tight">{resumeAnalysis?.backendSystemDesignExposure ? "Detected" : "Not Found"}</p>
                      </div>
                    </div>
                    <div className="glass-card p-6 bg-zinc-950/50 flex flex-col items-center justify-center text-center border-zinc-800/30 hover:border-zinc-700/50 transition-colors">
                      <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3">Skill Count</h3>
                      <p className="text-lg font-bold text-white tracking-tight">{resumeAnalysis?.skills.length} Extracted</p>
                    </div>
                  </div>

                  <div className="glass-card p-8 bg-zinc-950/50 mb-8 border-zinc-800/30">
                    <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-6">Extracted Skills</h3>
                    <div className="flex flex-wrap gap-3">
                      {resumeAnalysis?.skills.map((skill, i) => (
                        <div key={i} className={cn(
                          "px-4 py-2 rounded-xl border flex items-center gap-3 group transition-all duration-300",
                          skill.level === 'Advanced' 
                            ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.05)]" 
                            : "bg-zinc-900 border-zinc-800 text-zinc-400"
                        )}>
                          <span className="text-sm font-semibold">{skill.name}</span>
                          <span className={cn(
                            "text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md",
                            skill.level === 'Advanced' ? "bg-emerald-500/20 text-emerald-400" :
                            skill.level === 'Intermediate' ? "bg-amber-500/10 text-amber-500" :
                            "bg-zinc-800 text-zinc-500"
                          )}>
                            {skill.level}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="glass-card p-8 bg-rose-500/[0.02] border-rose-500/10">
                      <h3 className="flex items-center gap-3 text-rose-500 font-bold mb-6">
                        <AlertCircle size={18} />
                        Missing Skill Gaps
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {resumeAnalysis?.missingSkills.map((skill, i) => (
                          <span key={i} className="px-3 py-1 rounded-lg bg-rose-500/5 border border-rose-500/10 text-xs font-medium text-rose-500/80">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="glass-card p-8 bg-emerald-500/[0.02] border-emerald-500/10">
                      <h3 className="flex items-center gap-3 text-emerald-500 font-bold mb-6">
                        <Zap size={18} />
                        Actionable Improvements
                      </h3>
                      <ul className="space-y-3">
                        {resumeAnalysis?.improvementSuggestions.map((suggestion, i) => (
                          <li key={i} className="flex gap-3 text-zinc-400 text-sm leading-relaxed">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/40 mt-1.5 shrink-0" />
                            {suggestion}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="glass-card p-8 bg-zinc-950/50">
                    <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">AI Summary</h3>
                    <p className="text-zinc-400 leading-relaxed text-sm italic">"{resumeAnalysis?.summary}"</p>
                  </div>

                  <div className="flex justify-between items-center pt-8">
                    <button 
                      onClick={() => setShowResumeReport(false)}
                      className="text-zinc-500 hover:text-zinc-300 text-sm font-semibold transition-colors"
                    >
                      ← Re-analyze Resume
                    </button>
                    <button 
                      onClick={proceedToGithub} 
                      className="btn-primary flex items-center gap-3 px-10"
                    >
                      Continue to GitHub Insights <ChevronRight size={20} />
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.section>
          )}

          {currentStep === 'github' && (
            <motion.section 
              key="github"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-4xl mx-auto p-8 lg:p-20"
            >
              {!showGithubReport ? (
                <>
                  <div className="mb-12">
                    <h2 className="text-4xl font-bold text-white mb-3 tracking-tight">GitHub Ecosystem</h2>
                    <p className="text-zinc-500 text-lg font-medium">Quantify your open-source contributions and project diversity.</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">GitHub Profile URL</label>
                      <div className="relative">
                        <Github className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={20} />
                        <input 
                          type="text" 
                          className="input-field pl-12 py-4 text-lg" 
                          placeholder="github.com/yourusername"
                          value={githubData.link}
                          onChange={(e) => setGithubData({...githubData, link: e.target.value})}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Public Repositories</label>
                      <input 
                        type="number" 
                        className="input-field py-4" 
                        placeholder="e.g. 15"
                        value={githubData.repos || ''}
                        onChange={(e) => setGithubData({...githubData, repos: parseInt(e.target.value) || 0})}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Core Stack</label>
                      <input 
                        type="text" 
                        className="input-field py-4" 
                        placeholder="e.g. React, Node, Rust"
                        value={githubData.languages}
                        onChange={(e) => setGithubData({...githubData, languages: e.target.value})}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Best Project Description (Optional)</label>
                      <textarea 
                        className="input-field py-4 h-32 resize-none" 
                        placeholder="Briefly describe your most complex or proudest project..."
                        value={githubData.bestProject}
                        onChange={(e) => setGithubData({...githubData, bestProject: e.target.value})}
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-end">
                    <button 
                      onClick={handleGithubSubmit} 
                      disabled={isLoading || !githubData.link}
                      className="btn-primary flex items-center gap-3 px-8"
                    >
                      {isLoading ? <Loader2 className="animate-spin" size={20} /> : <>Analyze GitHub Profile <ChevronRight size={20} /></>}
                    </button>
                  </div>
                </>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-8"
                >
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h2 className="text-4xl font-bold text-white mb-2 tracking-tight">GitHub Intelligence Report</h2>
                      <p className="text-zinc-500 font-medium">Analysis of your digital footprint and technical maturity.</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <div className="px-5 py-2 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-xs font-bold uppercase tracking-widest">
                        {githubAnalysis?.maturity}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Skill Strength</span>
                        <motion.span 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-xl font-mono font-bold text-brand-primary"
                        >
                          {githubAnalysis?.score}%
                        </motion.span>
                      </div>
                    </div>
                  </div>

                  <div className="glass-card p-8 bg-zinc-950/50 mb-8 overflow-hidden relative">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">GitHub Skill Strength Score</span>
                      <span className="text-sm font-mono font-bold text-white">{githubAnalysis?.score}/100</span>
                    </div>
                    <div className="h-3 w-full bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${githubAnalysis?.score}%` }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        className="h-full bg-gradient-to-r from-brand-primary to-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="glass-card p-8 bg-zinc-950/50">
                      <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">Skill Diversity</h3>
                      <p className="text-zinc-300 leading-relaxed">{githubAnalysis?.diversity}</p>
                    </div>
                    <div className="glass-card p-8 bg-zinc-950/50">
                      <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">Project Depth</h3>
                      <p className="text-zinc-300 leading-relaxed">{githubAnalysis?.depth}</p>
                    </div>
                  </div>

                  <div className="glass-card p-8 bg-brand-primary/[0.02] border-brand-primary/10">
                    <h3 className="flex items-center gap-3 text-zinc-100 font-bold mb-6">
                      <Zap className="text-brand-primary" size={18} />
                      Strategic Insights
                    </h3>
                    <ul className="space-y-4">
                      {githubAnalysis?.insights.map((insight, i) => (
                        <li key={i} className="flex gap-4 text-zinc-400 text-sm leading-relaxed">
                          <div className="w-1.5 h-1.5 rounded-full bg-brand-primary/40 mt-1.5 shrink-0" />
                          {insight}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex justify-between items-center pt-8">
                    <button 
                      onClick={() => setShowGithubReport(false)}
                      className="text-zinc-500 hover:text-zinc-300 text-sm font-semibold transition-colors"
                    >
                      ← Edit Profile Data
                    </button>
                    <button 
                      onClick={proceedToDSA} 
                      disabled={isLoading}
                      className="btn-primary flex items-center gap-3 px-10"
                    >
                      {isLoading ? <Loader2 className="animate-spin" size={20} /> : <>Proceed to DSA Assessment <ChevronRight size={20} /></>}
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.section>
          )}

          {currentStep === 'dsa' && (
            <motion.section 
              key="dsa"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-4xl mx-auto p-8 lg:p-20"
            >
              {!showDSAReport ? (
                <>
                  <div className="mb-12 flex justify-between items-end">
                    <div>
                      <h2 className="text-4xl font-bold text-white mb-3 tracking-tight">Mini DSA Skill Assessment</h2>
                      <p className="text-zinc-500 text-lg font-medium">Algorithmic and conceptual challenges to measure your problem-solving depth.</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Question</p>
                      <p className="text-2xl font-mono text-brand-primary">{currentDSAIndex + 1} / 5</p>
                    </div>
                  </div>
                  
                  <div className="space-y-10 mb-16">
                    {dsaQuestions.length > 0 && (
                      <motion.div 
                        key={dsaQuestions[currentDSAIndex].id} 
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="glass-card p-10 relative group border-zinc-800/50"
                      >
                        <div className="flex items-center gap-3 mb-8">
                          <span className="w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-500">
                            0{currentDSAIndex + 1}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-primary/80 bg-brand-primary/5 px-3 py-1 rounded-full border border-brand-primary/10">
                            {dsaQuestions[currentDSAIndex].topic}
                          </span>
                        </div>
                        
                        <p className="text-2xl text-zinc-100 mb-10 font-medium leading-relaxed">
                          {dsaQuestions[currentDSAIndex].question}
                        </p>
                        
                        <div className="space-y-4">
                          <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Your Answer / Logic</label>
                          <textarea 
                            className="input-field py-5 h-48 resize-none font-mono text-sm leading-relaxed" 
                            placeholder="Explain your logic or provide a code snippet..."
                            value={dsaAnswers[dsaQuestions[currentDSAIndex].id] || ''}
                            onChange={(e) => setDsaAnswers({...dsaAnswers, [dsaQuestions[currentDSAIndex].id]: e.target.value})}
                          />
                        </div>
                      </motion.div>
                    )}
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="h-1.5 flex-1 bg-zinc-900 rounded-full overflow-hidden mr-10 border border-zinc-800/50">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${((currentDSAIndex + 1) / 5) * 100}%` }}
                        className="h-full bg-brand-primary"
                      />
                    </div>
                    
                    {currentDSAIndex < 4 ? (
                      <button 
                        onClick={() => setCurrentDSAIndex(prev => prev + 1)}
                        disabled={!dsaAnswers[dsaQuestions[currentDSAIndex]?.id]}
                        className="btn-primary flex items-center gap-3 px-10"
                      >
                        Next Question <ChevronRight size={20} />
                      </button>
                    ) : (
                      <button 
                        onClick={handleDSASubmit}
                        disabled={isLoading || !dsaAnswers[dsaQuestions[currentDSAIndex]?.id]}
                        className="btn-primary flex items-center gap-3 px-10"
                      >
                        {isLoading ? <Loader2 className="animate-spin" size={20} /> : <>Evaluate Performance <ChevronRight size={20} /></>}
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-8"
                >
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h2 className="text-4xl font-bold text-white mb-2 tracking-tight">DSA Performance Report</h2>
                      <p className="text-zinc-500 font-medium">Algorithmic reasoning and logic evaluation.</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Logic Score</span>
                        <div className="text-3xl font-mono font-bold text-brand-primary flex items-baseline">
                          <AnimatedNumber value={dsaScore} />
                          <span className="text-sm ml-0.5 text-brand-primary/60">%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="glass-card p-8 bg-zinc-950/50 mb-8 overflow-hidden relative border-zinc-800/50">
                    <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-brand-primary/20 to-transparent" />
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">DSA Proficiency Score</span>
                      <span className="text-sm font-mono font-bold text-white">{dsaScore}/100</span>
                    </div>
                    <div className="h-4 w-full bg-zinc-900/50 rounded-full overflow-hidden border border-zinc-800/50 p-1">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${dsaScore}%` }}
                        transition={{ duration: 1.5, ease: [0.34, 1.56, 0.64, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-brand-primary via-emerald-400 to-teal-400 shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="glass-card p-6 bg-emerald-500/5 border-emerald-500/20">
                      <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Strongest Topic</span>
                      <p className="text-white font-bold text-lg">{dsaFeedback?.strongestTopic}</p>
                    </div>
                    <div className="glass-card p-6 bg-rose-500/5 border-rose-500/20">
                      <span className="text-[10px] font-bold text-rose-500 uppercase tracking-widest mb-2 block">Weakest Topic</span>
                      <p className="text-white font-bold text-lg">{dsaFeedback?.weakestTopic}</p>
                    </div>
                  </div>

                  <div className="mb-8">
                    <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                      <BookOpen size={14} className="text-brand-primary" />
                      Personalized Improvement Plan
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {dsaFeedback?.suggestions.map((s, i) => (
                        <motion.div 
                          key={i}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className="glass-card p-6 bg-zinc-900/30 border-zinc-800/50 hover:border-brand-primary/30 transition-colors group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center mb-4 group-hover:bg-brand-primary/20 transition-colors">
                            <span className="text-xs font-bold text-brand-primary">{i + 1}</span>
                          </div>
                          <p className="text-zinc-400 text-sm leading-relaxed">{s}</p>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  <div className="glass-card p-8 bg-brand-primary/[0.02] border-brand-primary/10">
                    <h3 className="flex items-center gap-3 text-zinc-100 font-bold mb-6">
                      <Zap className="text-brand-primary" size={18} />
                      Logic Evaluation Report
                    </h3>
                    <div className="text-zinc-400 text-sm leading-relaxed whitespace-pre-wrap">
                      <Markdown>{dsaFeedback?.feedback}</Markdown>
                    </div>
                  </div>

                  <div className="flex justify-end pt-8">
                    <button 
                      onClick={proceedToInterview} 
                      disabled={isLoading}
                      className="btn-primary flex items-center gap-3 px-10"
                    >
                      {isLoading ? <Loader2 className="animate-spin" size={20} /> : <>Proceed to Interview Sim <ChevronRight size={20} /></>}
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.section>
          )}

          {currentStep === 'interview' && (
            <motion.section 
              key="interview"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="max-w-4xl mx-auto p-8 lg:p-20"
            >
              <div className="mb-12">
                <h2 className="text-4xl font-bold text-white mb-3 tracking-tight">Interview Simulation</h2>
                <p className="text-zinc-500 text-lg font-medium">Gemini is acting as your lead interviewer. Be precise and professional.</p>
              </div>
              
              <div className="space-y-10 mb-16">
                {interviewQuestions.map((q, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="glass-card p-10"
                  >
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center">
                        <MessageSquare className="text-brand-primary" size={20} />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                        {q.type} Round
                      </span>
                    </div>
                    
                    <p className="text-2xl text-zinc-100 mb-10 font-semibold tracking-tight leading-snug">{q.question}</p>
                    
                    <div className="relative">
                      <textarea 
                        className="input-field h-48 py-6 px-8 resize-none text-lg leading-relaxed bg-zinc-950/80"
                        placeholder="Type your detailed response here..."
                        value={interviewAnswers[idx] || ''}
                        onChange={(e) => {
                          const newAnswers = [...interviewAnswers];
                          newAnswers[idx] = e.target.value;
                          setInterviewAnswers(newAnswers);
                        }}
                      />
                      <div className="absolute bottom-4 right-6 text-[10px] font-bold text-zinc-700 uppercase tracking-widest">
                        {interviewAnswers[idx]?.length || 0} characters
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
              
              <div className="flex justify-end">
                <button 
                  onClick={handleInterviewSubmit} 
                  disabled={isLoading || interviewAnswers.filter(a => a?.trim()).length < 3}
                  className="btn-primary flex items-center gap-3 px-10"
                >
                  {isLoading ? <Loader2 className="animate-spin" size={20} /> : <>Generate Twin Report <ChevronRight size={20} /></>}
                </button>
              </div>
            </motion.section>
          )}

          {currentStep === 'summary' && (
            <motion.section 
              key="summary"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="max-w-4xl mx-auto p-8 lg:p-20"
            >
              <div className="text-center mb-16">
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-[10px] font-bold uppercase tracking-widest mb-6"
                >
                  <Trophy size={14} />
                  <span>Assessment Phase Complete</span>
                </motion.div>
                <h2 className="text-5xl font-bold text-white tracking-tight mb-4">SkillTwin Final Career <br />Intelligence Report</h2>
                <p className="text-zinc-500 font-medium">Aggregated performance metrics across all evaluation vectors.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
                <div className="glass-card p-8 bg-zinc-950/50 border-zinc-800/50 relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500/50" />
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Vector 01</p>
                      <h3 className="text-xl font-bold text-white">Resume Strength</h3>
                    </div>
                    <div className="text-3xl font-mono font-bold text-emerald-400">
                      <AnimatedNumber value={resumeAnalysis?.resumeStrengthScore || 0} />
                      <span className="text-sm ml-0.5 opacity-50">%</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${resumeAnalysis?.resumeStrengthScore || 0}%` }}
                      className="h-full bg-emerald-500"
                    />
                  </div>
                </div>

                <div className="glass-card p-8 bg-zinc-950/50 border-zinc-800/50 relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-1 h-full bg-blue-500/50" />
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Vector 02</p>
                      <h3 className="text-xl font-bold text-white">GitHub Strength</h3>
                    </div>
                    <div className="text-3xl font-mono font-bold text-blue-400">
                      <AnimatedNumber value={githubAnalysis?.score || 0} />
                      <span className="text-sm ml-0.5 opacity-50">%</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${githubAnalysis?.score || 0}%` }}
                      className="h-full bg-blue-500"
                    />
                  </div>
                </div>

                <div className="glass-card p-8 bg-zinc-950/50 border-zinc-800/50 relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-1 h-full bg-brand-primary/50" />
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Vector 03</p>
                      <h3 className="text-xl font-bold text-white">DSA Assessment</h3>
                    </div>
                    <div className="text-3xl font-mono font-bold text-brand-primary">
                      <AnimatedNumber value={dsaScore} />
                      <span className="text-sm ml-0.5 opacity-50">%</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${dsaScore}%` }}
                      className="h-full bg-brand-primary"
                    />
                  </div>
                </div>

                <div className="glass-card p-8 bg-zinc-950/50 border-zinc-800/50 relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-1 h-full bg-purple-500/50" />
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Vector 04</p>
                      <h3 className="text-xl font-bold text-white">Interview Performance</h3>
                    </div>
                    <div className="text-3xl font-mono font-bold text-purple-400">
                      <AnimatedNumber value={interviewScore} />
                      <span className="text-sm ml-0.5 opacity-50">%</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${interviewScore}%` }}
                      className="h-full bg-purple-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center gap-8">
                <button 
                  onClick={handleGenerateFinalReport}
                  disabled={isLoading}
                  className="btn-primary flex items-center gap-4 px-12 py-5 text-lg group"
                >
                  {isLoading ? (
                    <Loader2 className="animate-spin" size={24} />
                  ) : (
                    <>
                      Generate Final SkillTwin Report
                      <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
                <p className="text-zinc-600 text-xs font-bold uppercase tracking-[0.2em]">Final Synthesis Phase</p>
              </div>
            </motion.section>
          )}

          {currentStep === 'results' && finalReport && (
            <motion.section 
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-8 lg:p-16 max-w-7xl mx-auto"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
                {/* Main Score & Summary */}
                <div className="lg:col-span-8 glass-card p-12 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-brand-primary/5 rounded-full blur-[120px] -mr-48 -mt-48 transition-all duration-1000 group-hover:bg-brand-primary/10" />
                  
                  <div className="relative flex flex-col md:flex-row items-center gap-16 relative z-10">
                    <div className="relative w-72 h-72 shrink-0">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 256 256">
                        <circle
                          cx="128"
                          cy="128"
                          r="110"
                          stroke="currentColor"
                          strokeWidth="12"
                          fill="transparent"
                          className="text-zinc-900"
                        />
                        <motion.circle
                          cx="128"
                          cy="128"
                          r="110"
                          stroke="currentColor"
                          strokeWidth="12"
                          fill="transparent"
                          strokeDasharray={691.15}
                          initial={{ strokeDashoffset: 691.15 }}
                          animate={{ strokeDashoffset: 691.15 - (691.15 * finalReport.readinessScore) / 100 }}
                          transition={{ duration: 2.5, ease: [0.22, 1, 0.36, 1] }}
                          className={categoryStyles?.stroke || "text-brand-primary"}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <div className="flex items-baseline">
                          <motion.span 
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 1, duration: 0.5 }}
                            className="text-8xl font-bold text-white tracking-tighter"
                          >
                            <AnimatedNumber value={finalReport.readinessScore} />
                          </motion.span>
                          <span className="text-2xl font-bold text-zinc-600 ml-1">%</span>
                        </div>
                        <span className="text-[10px] text-zinc-500 uppercase tracking-[0.4em] font-bold mt-2">Readiness Index</span>
                      </div>
                    </div>
                    
                    <div className="flex-1 text-center md:text-left">
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        className={cn(
                          "inline-flex items-center gap-2 px-6 py-2 rounded-full border text-sm font-bold uppercase tracking-widest mb-8 shadow-lg",
                          categoryStyles?.bg,
                          categoryStyles?.border,
                          categoryStyles?.color
                        )}
                      >
                        <Trophy size={16} />
                        {finalReport.category}
                      </motion.div>
                      <h2 className="text-6xl font-bold text-white mb-8 tracking-tight leading-[1.1]">Digital Twin <br />Analysis Complete</h2>
                      <p className="text-zinc-400 text-xl leading-relaxed font-medium max-w-xl">{finalReport.explanation}</p>
                    </div>
                  </div>
                </div>

                {/* Radar Distribution */}
                <div className="lg:col-span-4 glass-card p-10 flex flex-col items-center justify-center bg-black/60 border-zinc-800/50 group relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                  
                  <div className="text-center mb-10 relative z-10">
                    <h3 className="text-[10px] font-bold text-emerald-500 uppercase tracking-[0.5em] mb-3">Neural Mapping</h3>
                    <h4 className="text-2xl font-bold text-white tracking-tight">Your Digital Skill Twin Visualization</h4>
                  </div>
                  
                  <div className="w-full h-80 relative z-10">
                    {/* Neon Glow Background */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-48 h-48 bg-emerald-500/10 rounded-full blur-[100px] animate-pulse" />
                    </div>

                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="80%" data={finalReport.radarData}>
                        <defs>
                          <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="2.5" result="blur" />
                            <feComposite in="SourceGraphic" in2="blur" operator="over" />
                          </filter>
                        </defs>
                        <PolarGrid stroke="#18181b" strokeWidth={1} />
                        <PolarRadiusAxis 
                          angle={30} 
                          domain={[0, 100]} 
                          tick={false} 
                          axisLine={false} 
                        />
                        <PolarAngleAxis 
                          dataKey="subject" 
                          tick={{ fill: '#f4f4f5', fontSize: 11, fontWeight: 700, letterSpacing: '0.05em' }} 
                        />
                        <Tooltip 
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload;
                              return (
                                <div className="bg-zinc-950/95 backdrop-blur-xl border border-emerald-500/30 p-4 rounded-xl shadow-[0_0_30px_rgba(16,185,129,0.15)] max-w-[240px]">
                                  <p className="text-emerald-400 font-bold text-[10px] uppercase tracking-[0.2em] mb-1">{data.subject}</p>
                                  <div className="flex items-baseline gap-2 mb-2">
                                    <span className="text-3xl font-black text-white">{data.A}</span>
                                    <span className="text-zinc-500 text-xs font-bold">/ 100</span>
                                  </div>
                                  <p className="text-zinc-400 text-[11px] leading-relaxed font-medium">
                                    {SKILL_EXPLANATIONS[data.subject] || 'Intelligence metric based on performance indicators.'}
                                  </p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Radar
                          name="Skill Twin"
                          dataKey="A"
                          stroke="#10b981"
                          strokeWidth={3}
                          fill="#10b981"
                          fillOpacity={0.2}
                          filter="url(#neonGlow)"
                          animationDuration={3000}
                          animationBegin={200}
                          animationEasing="ease-in-out"
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                  
                  <div className="mt-8 flex items-center justify-center gap-6 text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] relative z-10">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                      <span className="text-zinc-300">Live Intelligence</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-zinc-800" />
                      <span>System Baseline</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Insights Column */}
                <div className="lg:col-span-4 space-y-8">
                  <div className="space-y-4">
                    <h4 className="text-[10px] font-bold text-zinc-600 uppercase tracking-[0.4em] ml-2">Competitive Edge</h4>
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.7 }}
                      className="glass-card p-8 bg-brand-primary/[0.02] border-brand-primary/10"
                    >
                      <h3 className="flex items-center gap-3 text-zinc-100 font-bold mb-6 text-lg">
                        <div className="w-8 h-8 rounded-lg bg-brand-primary/10 flex items-center justify-center">
                          <CheckCircle2 className="text-brand-primary" size={18} />
                        </div>
                        Strongest Advantage
                      </h3>
                      <p className="text-zinc-400 text-[15px] leading-relaxed font-medium bg-zinc-950/50 p-5 rounded-xl border border-brand-primary/10 shadow-inner">
                        {finalReport.strongestAdvantage}
                      </p>
                    </motion.div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-[10px] font-bold text-zinc-600 uppercase tracking-[0.4em] ml-2">Risk Mitigation</h4>
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.75 }}
                      className="glass-card p-8 bg-red-500/[0.02] border-red-500/10"
                    >
                      <h3 className="flex items-center gap-3 text-zinc-100 font-bold mb-6 text-lg">
                        <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center">
                          <ShieldAlert className="text-red-500" size={18} />
                        </div>
                        Hiring Risk Factors
                      </h3>
                      <ul className="space-y-4">
                        {finalReport.hiringRiskFactors.map((r, i) => (
                          <li key={i} className="flex gap-4 text-zinc-500 text-[14px] leading-relaxed group">
                            <div className="w-1.5 h-1.5 rounded-full bg-red-500/40 mt-2 shrink-0 group-hover:bg-red-500 transition-colors" />
                            {r}
                          </li>
                        ))}
                      </ul>
                    </motion.div>

                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6 }}
                      className="glass-card p-8 bg-amber-500/[0.02] border-amber-500/10"
                    >
                      <h3 className="flex items-center gap-3 text-zinc-100 font-bold mb-6 text-lg">
                        <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                          <AlertCircle className="text-amber-500" size={18} />
                        </div>
                        Critical Gaps
                      </h3>
                      <ul className="space-y-4">
                        {finalReport.weaknesses.map((w, i) => (
                          <li key={i} className="flex gap-4 text-zinc-500 text-[14px] leading-relaxed group">
                            <div className="w-1.5 h-1.5 rounded-full bg-amber-500/40 mt-2 shrink-0 group-hover:bg-amber-500 transition-colors" />
                            {w}
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  </div>
                </div>

                {/* Roadmap Column */}
                <div className="lg:col-span-8 space-y-8">
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 }}
                    className="glass-card p-12 bg-zinc-950/30"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-12">
                      <h3 className="flex items-center gap-3 text-zinc-100 font-bold text-2xl tracking-tight">
                        <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center">
                          <Calendar className="text-brand-primary" size={22} />
                        </div>
                        30-Day Growth Roadmap
                      </h3>
                      <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                        <Zap size={12} className="text-brand-primary" />
                        AI Generated Strategy
                      </div>
                    </div>
                    
                    <div className="roadmap-timeline relative pl-8 border-l border-zinc-800 space-y-12">
                      <div className="markdown-body prose prose-invert max-w-none prose-h1:text-brand-primary prose-h2:text-zinc-200 prose-h3:text-zinc-300 prose-strong:text-white prose-p:text-zinc-400">
                        <Markdown>{finalReport.roadmap}</Markdown>
                      </div>
                    </div>
                  </motion.div>

                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.9 }}
                    className="glass-card p-8 bg-zinc-950/50"
                  >
                    <h3 className="flex items-center gap-3 text-zinc-100 font-bold mb-8 text-lg">
                      <div className="w-8 h-8 rounded-lg bg-brand-primary/10 flex items-center justify-center">
                        <Code2 className="text-brand-primary" size={18} />
                      </div>
                      Technical Stack Analysis
                    </h3>
                    <div className="flex flex-wrap gap-3">
                      {resumeAnalysis?.skills.map((s, i) => (
                        <span key={i} className="px-5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:border-brand-primary/30 transition-all hover:scale-105 cursor-default">
                          {s.name} <span className="text-zinc-700 mx-2">|</span> <span className="text-brand-primary/80 uppercase tracking-tighter">{s.level}</span>
                        </span>
                      ))}
                    </div>
                  </motion.div>
                </div>
              </div>
              
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.2 }}
                className="mt-20 flex flex-col items-center gap-6"
              >
                <button 
                  onClick={() => window.location.reload()} 
                  className="btn-secondary flex items-center gap-3 px-12 py-4 text-lg"
                >
                  Restart Analysis Engine
                </button>
                <p className="text-zinc-700 text-xs font-bold uppercase tracking-[0.3em]">SkillTwin AI v1.0.4</p>
              </motion.div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

const SKILL_EXPLANATIONS: Record<string, string> = {
  'DSA': 'Data Structures & Algorithms: Problem-solving efficiency and logical reasoning.',
  'Backend': 'Backend Development: Server-side logic, databases, and API architecture.',
  'Frontend': 'Frontend Development: User interface design, responsiveness, and interactivity.',
  'AI/ML': 'AI & Machine Learning: Understanding of models, data processing, and intelligence.',
  'System Design': 'System Design: Scalability, distributed systems, and high-level architecture.',
  'Communication': 'Communication: Ability to articulate technical concepts and collaborate.'
};

function AnimatedNumber({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = value;
    if (start === end) return;

    const duration = 1500;
    const increment = end / (duration / 16);
    
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setDisplayValue(end);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(start));
      }
    }, 16);

    return () => clearInterval(timer);
  }, [value]);

  return <span>{displayValue}</span>;
}

function SidebarItem({ icon, label, active, completed }: { icon: React.ReactNode, label: string, active: boolean, completed: boolean }) {
  return (
    <div className={cn(
      "flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 border border-transparent group cursor-default",
      active ? "sidebar-item-active shadow-lg" : "text-zinc-600 hover:text-zinc-400 hover:bg-zinc-900/30",
      !active && completed && "text-zinc-400"
    )}>
      <div className={cn(
        "w-10 h-10 rounded-xl flex items-center justify-center border transition-all duration-500",
        active ? "border-brand-primary/30 bg-brand-primary/10 text-brand-primary" : "border-zinc-800/50 bg-zinc-950/50",
        completed && !active && "border-brand-primary/20 bg-brand-primary/5 text-brand-primary/60"
      )}>
        {completed && !active ? <CheckCircle2 size={18} /> : icon}
      </div>
      <span className="font-semibold text-sm tracking-tight">{label}</span>
      {active && (
        <motion.div 
          layoutId="sidebar-indicator"
          className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-primary shadow-[0_0_10px_rgba(16,185,129,0.5)]"
        />
      )}
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="glass-card p-12 text-left hover:border-emerald-500/30 transition-all duration-700 group relative overflow-hidden">
      <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-[80px] opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
      <div className="w-16 h-16 rounded-2xl bg-black border border-zinc-800 flex items-center justify-center mb-10 group-hover:border-emerald-500/30 group-hover:text-emerald-400 transition-all duration-500 shadow-inner relative z-10">
        {React.isValidElement(icon) ? React.cloneElement(icon as React.ReactElement<any>, { size: 32 }) : icon}
      </div>
      <h3 className="text-2xl font-bold text-white mb-5 tracking-tight relative z-10">{title}</h3>
      <p className="text-zinc-500 text-base leading-relaxed font-medium relative z-10">{desc}</p>
    </div>
  );
}
