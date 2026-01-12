
import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, BookCopy, Sparkles, Users, FileText, 
  ChevronLeft, BarChart3, PlusCircle, ArrowRight, Loader2,
  Clock, CheckCircle2, MessageSquare, ClipboardList, Zap,
  Upload, X, Info, Target, List, Lightbulb, BookOpen, Save,
  RotateCcw, Trash2, Edit3, Send, ListChecks, Paperclip, FileDown, 
  FileType, Layout
} from 'lucide-react';
import { Classroom, Subject, Grade, User, LessonPlan, ClassroomMaterial, MaterialType, Question, HistoryItem } from '../types.ts';
import { generateLessonPlan } from '../services/geminiService.ts';
import LatexRenderer from './LatexRenderer.tsx';

const DB_KEY = 'lumdim_global_database_v1';

interface TeacherDashboardProps {
  user: User;
  onSelectClass: (id: string) => void;
  onOpenTool: (tool: 'PLANNER' | 'CHAT' | 'MATERIALS' | 'CLASSROOM') => void;
  onAddHistoryItem: (item: HistoryItem) => void;
  initialPlanToView?: LessonPlan | null;
}

const PLANNER_LOADING_STEPS = [
  "מנתח את נושא השיעור...",
  "בונה את גוף השיעור...",
  "מגדיר מטרות פדגוגיות...",
  "מתכנן פעילות קבוצתית חוויתית...",
  "מנסח שאלות לסיכום ודיון...",
  "מלטש את מערך השיעור הסופי..."
];

const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ user, onSelectClass, onOpenTool, onAddHistoryItem, initialPlanToView }) => {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'PLANNER'>('OVERVIEW');
  
  // Planner State
  const [plannerTopic, setPlannerTopic] = useState('');
  const [plannerGrade, setPlannerGrade] = useState('כיתה י\'');
  const [plannerInfo, setPlannerInfo] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [generatedPlan, setGeneratedPlan] = useState<LessonPlan | null>(null);
  const [plannerFile, setPlannerFile] = useState<{name: string, data: string} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = () => {
    const data = localStorage.getItem(DB_KEY);
    if (data) {
      const all = JSON.parse(data) as Classroom[];
      setClassrooms(all.filter(c => c.teacherId === user.id));
    }
  };

  useEffect(() => {
    loadData();
    window.addEventListener('storage', loadData);
    return () => window.removeEventListener('storage', loadData);
  }, [user.id]);

  useEffect(() => {
    if (initialPlanToView) {
      setGeneratedPlan(initialPlanToView);
      setActiveTab('PLANNER');
    }
  }, [initialPlanToView]);

  useEffect(() => {
    let interval: any;
    if (isGenerating) {
      interval = setInterval(() => {
        setLoadingStep(prev => (prev + 1) % PLANNER_LOADING_STEPS.length);
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  const stats = {
    totalStudents: classrooms.reduce((acc, c) => acc + (c.studentsCount || 0), 0),
    totalMaterials: classrooms.reduce((acc, c) => acc + (c.materials?.length || 0), 0),
    activeClasses: classrooms.length
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setPlannerFile({
        name: e.target.files[0].name,
        data: 'dummy_base64_data'
      });
    }
  };

  const handleGeneratePlanner = async () => {
    if (!plannerTopic) return;
    setIsGenerating(true);
    setLoadingStep(0);
    try {
      const plan = await generateLessonPlan(plannerTopic, plannerGrade, plannerInfo);
      setGeneratedPlan(plan);
      
      onAddHistoryItem({
        id: `plan-${Date.now()}`,
        timestamp: Date.now(),
        subject: Subject.MATH, 
        grade: plannerGrade as Grade,
        type: 'LESSON_PLAN',
        title: `מערך שיעור: ${plan.title}`,
        content: JSON.stringify(plan),
        isCorrect: true
      });

    } catch (e) {
      alert("אירעה שגיאה בייצור המערך.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-10 pb-20">
      {/* Teacher Header */}
      <div className="bg-gray-900 rounded-[3rem] p-10 md:p-16 text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 rounded-full blur-[100px] -mr-48 -mt-48"></div>
        <div className="relative z-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
            <div>
              <h1 className="text-4xl md:text-6xl font-black mb-4 tracking-tight">שלום, {user.name} 👋</h1>
              <p className="text-xl text-gray-400 font-medium max-w-xl leading-relaxed">
                ה-AI דואג לתכנון המערכים ולבדיקת המטלות, כדי שתוכלו להתמקד ביחס אישי לכל תלמיד ולהבטיח ש<span className="font-bold text-white underline decoration-primary/30">אף אחד לא יישאר מאחור</span>.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 w-full md:w-auto">
              <div className="bg-white/5 backdrop-blur-md p-6 rounded-[2rem] border border-white/10 text-center min-w-[140px]">
                <div className="text-3xl font-black text-primary mb-1">{stats.activeClasses}</div>
                <div className="text-[10px] font-bold text-gray-500 uppercase">כיתות מנוהלות</div>
              </div>
              <div className="bg-white/5 backdrop-blur-md p-6 rounded-[2rem] border border-white/10 text-center min-w-[140px]">
                <div className="text-3xl font-black text-secondary mb-1">{stats.totalStudents}</div>
                <div className="text-[10px] font-bold text-gray-500 uppercase">תלמידים במעקב</div>
              </div>
            </div>
          </div>

          <div className="flex gap-2 mt-12 bg-white/5 p-1.5 rounded-3xl w-fit border border-white/10">
            {[
              { id: 'OVERVIEW', label: 'לוח בקרה כיתתי', icon: LayoutDashboard },
              { id: 'PLANNER', label: 'מחולל מערכי שיעור', icon: Zap }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-3 px-6 py-3 rounded-2xl text-sm font-black transition-all ${activeTab === tab.id ? 'bg-white text-gray-900 shadow-xl' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
              >
                <tab.icon size={18} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto">
        {activeTab === 'OVERVIEW' && (
          <div className="grid lg:grid-cols-3 gap-8 animate-fade-in text-right">
            <div className="lg:col-span-2 space-y-6">
              <h3 className="text-2xl font-black text-gray-900 px-4">ניהול כיתות ללא פערים</h3>
              {classrooms.length > 0 ? (
                <div className="grid md:grid-cols-2 gap-6">
                  {classrooms.map(c => (
                    <button
                      key={c.id}
                      onClick={() => onSelectClass(c.id)}
                      className="group bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-2 transition-all duration-300 text-right"
                    >
                      <div className="flex justify-between items-start mb-8">
                        <div className="bg-blue-50 p-4 rounded-2xl text-blue-600 group-hover:bg-primary group-hover:text-white transition-all shadow-sm">
                          <Users size={24} />
                        </div>
                        <span className="bg-gray-100 text-gray-500 px-3 py-1 rounded-full text-[10px] font-black">{c.id}</span>
                      </div>
                      <h4 className="text-xl font-black text-gray-800 mb-2">{c.name}</h4>
                      <p className="text-sm text-gray-400 font-bold mb-6">{c.subject} • {c.grade}</p>
                      <div className="flex items-center justify-between pt-6 border-t border-gray-50">
                        <span className="text-xs font-bold text-gray-400 flex items-center gap-1">
                          <ClipboardList size={14} />
                          {c.materials?.length || 0} חומרים פורסמו
                        </span>
                        <div className="flex items-center gap-1 text-primary font-black text-sm group-hover:translate-x-4 transition-transform">
                          <span>ניהול פדגוגי</span>
                          <ChevronLeft size={18} />
                        </div>
                      </div>
                    </button>
                  ))}
                  <button 
                    onClick={() => onOpenTool('CLASSROOM')}
                    className="bg-gray-50 border-2 border-dashed border-gray-200 p-8 rounded-[2.5rem] flex flex-col items-center justify-center text-gray-400 hover:bg-white hover:border-primary hover:text-primary transition-all group"
                  >
                    <PlusCircle size={48} className="mb-4 group-hover:rotate-90 transition-transform duration-500" />
                    <span className="font-black text-lg">פתיחת כיתה חדשה</span>
                  </button>
                </div>
              ) : (
                <div className="bg-white p-20 rounded-[3rem] text-center border-2 border-dashed border-gray-200">
                  <Users size={64} className="mx-auto text-gray-200 mb-6" />
                  <h4 className="text-2xl font-black text-gray-800 mb-2">טרם הקמת כיתות</h4>
                  <p className="text-gray-400 mb-8">הקם כיתה כדי להתחיל לצמצם פערים בעזרת המורה הדיגיטלי.</p>
                  <button onClick={() => onOpenTool('CLASSROOM')} className="bg-gray-900 text-white px-10 py-4 rounded-2xl font-black shadow-xl hover:bg-black transition-all">הקמת כיתה ראשונה</button>
                </div>
              )}
            </div>
            
            <div className="space-y-8">
              <h3 className="text-2xl font-black text-gray-900 px-4">כלים לצמצום פערים</h3>
              <div className="grid gap-4">
                <button onClick={() => onOpenTool('CHAT')} className="w-full flex items-center justify-between p-6 bg-indigo-600 text-white rounded-[2rem] shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all text-right group">
                  <div className="flex items-center gap-4">
                    <div className="bg-white/20 p-3 rounded-xl"><MessageSquare size={24} /></div>
                    <div>
                      <h5 className="font-black text-lg leading-tight">עוזר הוראה AI</h5>
                      <p className="text-white/60 text-xs font-bold">התייעצות פדגוגית</p>
                    </div>
                  </div>
                  <ChevronLeft size={24} className="text-white/40 group-hover:translate-x-4 transition-transform" />
                </button>
                
                <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm text-right">
                  <h4 className="font-black text-gray-800 mb-6 flex items-center gap-2">
                    <BarChart3 size={20} className="text-blue-500" />
                    תובנות למידה
                  </h4>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400 font-bold">הגשות היום</span>
                      <span className="font-black text-gray-800">12</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400 font-bold">תלמידים שזקוקים לחיזוק</span>
                      <span className="font-black text-red-500">2</span>
                    </div>
                    <div className="pt-4 border-t border-gray-50">
                      <div className="bg-blue-50 p-4 rounded-2xl flex items-center gap-3">
                        <CheckCircle2 size={20} className="text-blue-600" />
                        <span className="text-xs font-bold text-blue-800 leading-tight">ה-AI חסך לך 4 שעות עבודה על בדיקת מבחנים השבוע.</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'PLANNER' && (
          <div className="max-w-4xl mx-auto animate-fade-in">
            {isGenerating ? (
              <div className="bg-white rounded-[3rem] p-20 shadow-xl border border-gray-100 text-center min-h-[500px] flex flex-col items-center justify-center">
                <div className="relative mb-8">
                  <div className="absolute inset-0 bg-primary/20 rounded-full animate-ping"></div>
                  <div className="relative bg-primary text-white p-6 rounded-full shadow-lg">
                    <Zap size={48} className="animate-pulse" />
                  </div>
                </div>
                <h3 className="text-3xl font-black text-gray-900 mb-4 max-w-lg mx-auto leading-tight">מייצרים עבורך מערך שיעור מקצועי שיחסוך לך זמן תכנון יקר...</h3>
                <div className="text-lg text-gray-500 font-medium h-8">
                  {PLANNER_LOADING_STEPS[loadingStep]}
                </div>
              </div>
            ) : generatedPlan ? (
              <div className="space-y-8 animate-slide-up text-right" dir="rtl">
                <div className="flex items-center justify-between px-4">
                  <button onClick={() => setGeneratedPlan(null)} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 font-bold">
                    <ArrowRight size={20} />
                    <span>חזרה למחולל</span>
                  </button>
                  <div className="flex gap-2">
                    <button className="bg-white border-2 border-gray-100 p-3 rounded-xl text-gray-400 hover:text-primary hover:border-primary transition-all shadow-sm"><Save size={20}/></button>
                    <button onClick={() => window.print()} className="bg-gray-900 text-white px-6 py-2.5 rounded-xl font-black text-sm shadow-lg hover:bg-black transition-all">הדפס מערך שיעור</button>
                  </div>
                </div>

                <div className="bg-white rounded-[3rem] shadow-2xl border border-gray-100 overflow-hidden">
                  <div className="bg-primary p-10 md:p-14 text-white">
                    <h2 className="text-4xl md:text-5xl font-black mb-4">{generatedPlan.title}</h2>
                    <div className="flex flex-wrap gap-4 text-white/80 font-bold text-sm">
                      <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-lg"><Target size={16} /> <span>{plannerGrade}</span></div>
                      <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-lg"><Clock size={16} /> <span>45 דקות</span></div>
                    </div>
                  </div>
                  
                  <div className="p-10 md:p-14 space-y-12 bg-gray-50/30">
                    <section>
                      <h3 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3"><List className="text-primary" /> מטרות פדגוגיות</h3>
                      <div className="grid md:grid-cols-1 gap-3">
                        {generatedPlan.objectives.map((obj, i) => (
                          <div key={i} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm font-bold text-gray-700 flex items-center gap-3">
                            <div className="w-6 h-6 bg-blue-50 text-primary rounded-full flex items-center justify-center text-xs">{i+1}</div>
                            {obj}
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
                      <h3 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3"><Lightbulb className="text-yellow-500" /> פתיחת השיעור</h3>
                      <div className="text-lg leading-relaxed text-gray-700 italic border-r-4 border-yellow-100 pr-6 py-2">
                        {generatedPlan.introduction}
                      </div>
                    </section>

                    <section>
                      <h3 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3"><BookOpen className="text-indigo-500" /> גוף השיעור</h3>
                      <div className="bg-white p-10 rounded-[2.5rem] shadow-sm border border-gray-100 leading-relaxed text-gray-700 text-lg">
                        <LatexRenderer text={generatedPlan.mainContent} />
                      </div>
                    </section>

                    <section className="bg-emerald-50/50 p-8 rounded-[2.5rem] border border-emerald-100">
                      <h3 className="text-xl font-black text-emerald-900 mb-6 flex items-center gap-3"><Users className="text-emerald-600" /> פעילות חברתית / קבוצתית</h3>
                      <p className="text-lg text-emerald-800 leading-relaxed font-medium">
                        {generatedPlan.activity}
                      </p>
                    </section>

                    <section>
                      <h3 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3"><MessageSquare className="text-purple-500" /> סיכום ודיון כיתתי</h3>
                      <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 text-gray-700 font-medium">
                        {generatedPlan.summary}
                      </div>
                    </section>

                    <div className="pt-8 border-t border-gray-200">
                      <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">ציוד וחומרים נדרשים</h4>
                      <div className="flex flex-wrap gap-2">
                        {generatedPlan.resourcesNeeded.map((r, i) => (
                          <span key={i} className="bg-gray-100 text-gray-600 px-4 py-2 rounded-xl text-sm font-bold">{r}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-[3.5rem] p-10 md:p-16 shadow-2xl border border-gray-100 text-right space-y-12">
                <div className="text-center">
                  <div className="bg-primary/10 w-24 h-24 rounded-[2rem] flex items-center justify-center mx-auto mb-8 text-primary rotate-3">
                    <Zap size={48} />
                  </div>
                  <h2 className="text-4xl md:text-5xl font-black text-gray-900 mb-4">מחולל מערכי שיעור AI</h2>
                  <p className="text-xl text-gray-500 max-w-2xl mx-auto leading-relaxed">
                    חסוך שעות של תכנון. ה-AI יבנה עבורך מערך שיעור מובנה הכולל פתיחה חוויתית, גוף שיעור, פעילות וסיכום.
                  </p>
                </div>

                <div className="grid gap-8 max-w-3xl mx-auto text-right" dir="rtl">
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block pr-2">נושא השיעור</label>
                    <div className="flex flex-col md:flex-row gap-4">
                      <input 
                        type="text" 
                        value={plannerTopic}
                        onChange={e => setPlannerTopic(e.target.value)}
                        placeholder="מה הנושא? (למשל: שברים פשוטים)" 
                        className="flex-[3] p-6 bg-gray-50 border-2 border-gray-100 rounded-3xl font-bold text-lg outline-none focus:border-primary focus:bg-white transition-all shadow-inner text-right"
                      />
                      <select 
                        value={plannerGrade}
                        onChange={e => setPlannerGrade(e.target.value)}
                        className="flex-1 p-6 bg-gray-50 border-2 border-gray-100 rounded-3xl font-bold outline-none cursor-pointer focus:border-primary transition-all text-right"
                      >
                        {Object.values(Grade).map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block pr-2">דגשים לצמצום פערים</label>
                    <textarea 
                      value={plannerInfo}
                      onChange={e => setPlannerInfo(e.target.value)}
                      placeholder="למשל: תלמידים מתקשים בחילוק ארוך, דגש על הבנה ויזואלית..."
                      className="w-full p-6 bg-gray-50 border-2 border-gray-100 rounded-[2rem] font-medium outline-none focus:border-primary focus:bg-white transition-all h-32 resize-none shadow-inner text-right"
                    />
                  </div>

                  <button 
                    onClick={handleGeneratePlanner}
                    disabled={!plannerTopic || isGenerating}
                    className="w-full bg-gray-900 text-white py-6 rounded-[2rem] font-black text-2xl shadow-2xl hover:bg-black hover:-translate-y-1 transition-all flex items-center justify-center gap-4 mt-6 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <Sparkles size={28} className="text-yellow-400" />
                    <span>ייצר מערך שיעור וחלוץ זמן למורה</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherDashboard;
