
import React, { useState, useEffect, useRef } from 'react';
import { Classroom, ClassroomMaterial, Subject, Grade, User, Question, MaterialType, ClassroomSubmission, ClassroomMessage, HistoryItem } from '../types.ts';
import { generateSummary, generateQuestions, gradeOpenQuestion } from '../services/geminiService.ts';
import { 
  School, Plus, Users, UserPlus, BookOpen, FileText, PlusCircle, ArrowRight, Loader2, Sparkles, 
  Copy, Check, Trash2, X, ChevronLeft, Upload, FileDown, Info, Clock, Edit3, Eye, Send, ListChecks, ClipboardList, Layers, Hash, Rotate3d, Lightbulb, Play, Trophy, PlusSquare, MinusCircle, CheckCircle2, Calendar, Paperclip, AlertCircle, BellRing, Type as TypeIcon, MessageSquare, UserCircle, QrCode, ExternalLink, BarChart3, ShieldCheck, UserCheck, Settings2, ArrowLeft, Save
} from 'lucide-react';
import LatexRenderer from './LatexRenderer.tsx';

const DB_KEY = 'lumdim_global_database_v1';

interface ClassroomViewProps {
  user: User;
  onBack: () => void;
  onStartTestPrep: (subject: Subject, grade: Grade, topic: string, days: number, attachment?: any) => void;
  onAddHistoryItem: (item: HistoryItem) => void;
}

const ClassroomView: React.FC<ClassroomViewProps> = ({ user, onBack, onStartTestPrep, onAddHistoryItem }) => {
  const [allGlobalClassrooms, setAllGlobalClassrooms] = useState<Classroom[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [activeClassId, setActiveClassId] = useState<string | null>(null);
  const [activeMaterial, setActiveMaterial] = useState<ClassroomMaterial | null>(null);
  const [loading, setLoading] = useState(false);
  const [isGrading, setIsGrading] = useState(false);
  const [activeTab, setActiveTab] = useState<'MATERIALS' | 'CHAT'>('MATERIALS');
  const [viewingSubmission, setViewingSubmission] = useState<ClassroomSubmission | null>(null);
  const [editingGrades, setEditingGrades] = useState<Record<string, number>>({});
  
  // Assignment Answer state
  const [assignmentAnswer, setAssignmentAnswer] = useState('');

  // Chat State
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Teacher Workspace State
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [draftMaterial, setDraftMaterial] = useState<Partial<ClassroomMaterial>>({
    type: 'SUMMARY',
    title: '',
    content: '',
    questions: [],
    testDate: '',
    dueDate: '',
    teacherAttachments: [],
    targetStudentIds: [],
    autoGradeByAI: true
  });

  // AI Generation Config
  const [aiMcqCount, setAiMcqCount] = useState(3);
  const [aiOpenCount, setAiOpenCount] = useState(2);
  const [messageRecipientMode, setMessageRecipientMode] = useState<'ALL' | 'SPECIFIC'>('ALL');

  const [activeSubTab, setActiveSubTab] = useState<'SUMMARY' | 'QUIZ' | 'SUBMIT' | 'SUBMISSIONS'>('SUMMARY');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, any>>({});
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [newClassSubject, setNewClassSubject] = useState<Subject>(Subject.MATH);
  const [newClassGrade, setNewClassGrade] = useState<Grade>(Grade.GRADE_7);

  // Ref for workspace file upload
  const workspaceFileInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachment, setAttachment] = useState<{file: File, name: string, data: string, mimeType: string} | null>(null);

  // Helper to handle UTF-8 characters in Base64 (fixes the btoa error)
  const encodeToBase64 = (str: string): string => {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  const loadFromDB = () => {
    const data = localStorage.getItem(DB_KEY);
    if (data) {
      setAllGlobalClassrooms(JSON.parse(data));
    }
  };

  useEffect(() => {
    loadFromDB();
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === DB_KEY) loadFromDB();
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    if (activeTab === 'CHAT' && activeClassId) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeTab, allGlobalClassrooms]);

  const saveToDB = (updatedList: Classroom[]) => {
    localStorage.setItem(DB_KEY, JSON.stringify(updatedList));
    setAllGlobalClassrooms(updatedList);
  };

  const myClassrooms = allGlobalClassrooms.filter(c => 
    c.teacherId === user.id || c.studentIds?.includes(user.id)
  );

  const activeClass = allGlobalClassrooms.find(c => c.id === activeClassId);
  const isTeacher = activeClass?.teacherId === user.id;

  const handleOpenCreateClass = () => {
    if (user.role !== 'TEACHER') {
      alert("רק מורה רשאי ליצור כיתה");
      return;
    }
    setIsCreating(true);
  };

  const handleCreateClass = () => {
    if (!newClassName.trim()) return;
    const newClass: Classroom = {
      id: Math.random().toString(36).substring(2, 8).toUpperCase(),
      name: newClassName,
      subject: newClassSubject,
      grade: newClassGrade,
      teacherName: user.name || 'מורה',
      teacherId: user.id,
      materials: [],
      messages: [],
      studentsCount: 0,
      students: [],
      studentIds: []
    };
    saveToDB([newClass, ...allGlobalClassrooms]);
    setIsCreating(false);
    setNewClassName('');
    setActiveClassId(newClass.id);
  };

  const handleJoinClass = () => {
    const code = joinCode.toUpperCase().trim();
    if (!code) return;

    const classIdx = allGlobalClassrooms.findIndex(c => c.id === code);
    if (classIdx === -1) {
      alert("קוד כיתה לא תקין.");
      return;
    }

    const updatedList = [...allGlobalClassrooms];
    const targetClass = { ...updatedList[classIdx] };

    if (targetClass.teacherId === user.id || targetClass.studentIds?.includes(user.id)) {
      setActiveClassId(code);
      setIsJoining(false);
      setJoinCode('');
      return;
    }

    if (!targetClass.studentIds) targetClass.studentIds = [];
    if (!targetClass.students) targetClass.students = [];
    
    targetClass.studentIds.push(user.id);
    targetClass.students.push(user.name || 'תלמיד');
    targetClass.studentsCount = targetClass.studentIds.length;

    updatedList[classIdx] = targetClass;
    saveToDB(updatedList);
    
    setActiveClassId(code);
    setIsJoining(false);
    setJoinCode('');
  };

  const handleSendMessage = () => {
    if (!chatInput.trim() || !activeClass) return;
    
    const newMessage: ClassroomMessage = {
      id: Date.now().toString(),
      senderId: user.id,
      senderName: user.name || 'תלמיד',
      text: chatInput,
      timestamp: Date.now()
    };

    const updatedList = allGlobalClassrooms.map(c => 
      c.id === activeClass.id ? { ...c, messages: [...(c.messages || []), newMessage] } : c
    );
    
    saveToDB(updatedList);
    
    // Log teacher messages to history
    if (isTeacher) {
        onAddHistoryItem({
            id: newMessage.id,
            timestamp: newMessage.timestamp,
            subject: activeClass.subject,
            grade: activeClass.grade,
            type: 'SUMMARY',
            title: `הודעה כיתתית: ${newMessage.text.substring(0, 30)}${newMessage.text.length > 30 ? '...' : ''}`,
            content: newMessage.text,
            isCorrect: true
        });
    }

    setChatInput('');
  };

  const handlePublish = () => {
    if (!activeClass || !draftMaterial.title) return;
    
    const newMat: ClassroomMaterial = {
      id: Date.now().toString(),
      title: draftMaterial.title,
      type: draftMaterial.type as MaterialType,
      content: draftMaterial.content || '',
      questions: draftMaterial.questions || [],
      testDate: draftMaterial.testDate,
      dueDate: draftMaterial.dueDate,
      timestamp: Date.now(),
      isPublished: true,
      teacherAttachments: draftMaterial.teacherAttachments || [],
      submissions: [],
      targetStudentIds: messageRecipientMode === 'ALL' ? undefined : draftMaterial.targetStudentIds,
      autoGradeByAI: draftMaterial.autoGradeByAI
    };

    const updatedList = allGlobalClassrooms.map(c => 
      c.id === activeClass.id ? { ...c, materials: [newMat, ...c.materials] } : c
    );
    
    saveToDB(updatedList);
    
    // Categorize for history
    const isPractice = newMat.type === 'TEST' || newMat.type === 'ASSIGNMENT';
    const typeLabel = {
        SUMMARY: 'סיכום',
        TEST: 'מבחן',
        ASSIGNMENT: 'מטלה',
        UPCOMING_TEST: 'התראה',
        MESSAGE: 'הודעה'
    }[newMat.type] || 'תוכן';

    onAddHistoryItem({
        id: newMat.id,
        timestamp: newMat.timestamp,
        subject: activeClass.subject,
        grade: activeClass.grade,
        type: isPractice ? 'PRACTICE' : 'SUMMARY',
        title: `פרסום ${typeLabel}: ${newMat.title}`,
        content: newMat.content,
        isCorrect: true
    });

    setWorkspaceOpen(false);
  };

  const handleAssignmentSubmit = () => {
    if (!activeClass || !activeMaterial || !assignmentAnswer.trim()) return;
    
    const submission: ClassroomSubmission = {
      studentId: user.id,
      studentName: user.name || 'תלמיד',
      timestamp: Date.now(),
      attachment: { 
        name: 'תשובות_מטלה.txt', 
        mimeType: 'text/plain', 
        data: encodeToBase64(assignmentAnswer) 
      },
      assignmentText: assignmentAnswer
    };

    const updatedList = allGlobalClassrooms.map(c => {
      if (c.id === activeClass.id) {
        return {
          ...c,
          materials: c.materials.map(m => 
            m.id === activeMaterial.id ? { ...m, submissions: [...(m.submissions || []), submission] } : m
          )
        };
      }
      return c;
    });

    saveToDB(updatedList);
    setAssignmentAnswer('');
    setActiveMaterial(null);
    alert('המטלה הוגשה בהצלחה!');

    // Add to general history
    onAddHistoryItem({
      id: `assignment-${Date.now()}`,
      timestamp: Date.now(),
      subject: activeClass.subject,
      grade: activeClass.grade,
      type: 'PRACTICE',
      title: `הגשת מטלה: ${activeMaterial.title}`,
      isCorrect: true
    });
  };

  const handleStudentSubmit = async () => {
    if (!activeClass || !activeMaterial) return;
    
    setIsGrading(true);
    let finalScore = 0;

    try {
      if (activeMaterial.autoGradeByAI) {
        const gradingTasks = activeMaterial.questions?.map(async (q) => {
          if (q.type === 'OPEN') {
            const res = await gradeOpenQuestion(q.text, q.modelAnswer || "", quizAnswers[q.id] || "");
            return res.score;
          } else {
            return quizAnswers[q.id] === q.correctIndex ? 100 : 0;
          }
        }) || [];
        
        const scores = await Promise.all(gradingTasks);
        if (scores.length > 0) {
          finalScore = Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length);
        }
      } else {
          // Manual basic calc
          const mcqs = activeMaterial.questions?.filter(q => q.type === 'MCQ' || !q.type) || [];
          if (mcqs.length > 0) {
              let correct = 0;
              mcqs.forEach(q => { if(quizAnswers[q.id] === q.correctIndex) correct++; });
              finalScore = Math.round((correct / mcqs.length) * 100);
          }
      }

      const base64Data = encodeToBase64(JSON.stringify(quizAnswers));
      const submission: ClassroomSubmission = {
        studentId: user.id,
        studentName: user.name || 'תלמיד',
        timestamp: Date.now(),
        attachment: { name: 'תשובות.json', mimeType: 'application/json', data: base64Data },
        quizResults: quizAnswers,
        aiScore: finalScore
      };

      const updatedList = allGlobalClassrooms.map(c => {
        if (c.id === activeClass.id) {
          return {
            ...c,
            materials: c.materials.map(m => 
              m.id === activeMaterial.id ? { ...m, submissions: [...(m.submissions || []), submission] } : m
            )
          };
        }
        return c;
      });

      saveToDB(updatedList);
      setQuizScore(finalScore);
      setQuizFinished(true);

      // CRITICAL: Sync to global history with final score
      onAddHistoryItem({
        id: `classroom-test-${Date.now()}`,
        timestamp: Date.now(),
        subject: activeClass.subject,
        grade: activeClass.grade,
        type: 'PRACTICE',
        title: `מבחן כיתתי: ${activeMaterial.title}`,
        isCorrect: finalScore >= 55,
        score: finalScore
      });

    } catch (e) {
      console.error(e);
      alert("אירעה שגיאה בשליחת המבחן. נסה שוב.");
    } finally {
      setLoading(false); // Fix potential loading freeze
      setIsGrading(false);
    }
  };

  const handleSaveTeacherGrades = () => {
    if (!activeClass || !activeMaterial || !viewingSubmission) return;

    const gradeValues = Object.values(editingGrades) as number[];
    const finalScore = gradeValues.length > 0 
      ? Math.round(gradeValues.reduce((a: number, b: number) => a + b, 0) / (activeMaterial.questions?.length || 1)) 
      : 0;

    const updatedList = allGlobalClassrooms.map(c => {
      if (c.id === activeClass.id) {
        return {
          ...c,
          materials: c.materials.map(m => {
            if (m.id === activeMaterial.id) {
              return {
                ...m,
                submissions: m.submissions?.map(s => {
                  if (s.studentId === viewingSubmission.studentId) {
                    return { ...s, teacherGrades: editingGrades, aiScore: finalScore };
                  }
                  return s;
                })
              };
            }
            return m;
          })
        };
      }
      return c;
    });

    saveToDB(updatedList);
    setViewingSubmission(prev => prev ? { ...prev, teacherGrades: editingGrades, aiScore: finalScore } : null);
    alert('הציונים נשמרו בהצלחה!');
    
    // Log the grading action to history
    onAddHistoryItem({
        id: `grading-${Date.now()}`,
        timestamp: Date.now(),
        subject: activeClass.subject,
        grade: activeClass.grade,
        type: 'PRACTICE',
        title: `בדיקת מטלה: ${viewingSubmission.studentName} (${activeMaterial.title})`,
        content: `ציון: ${finalScore}`,
        isCorrect: true
    });
  };

  const calculateScore = (submission: ClassroomSubmission, questions: Question[]) => {
    if (submission.aiScore !== undefined) return submission.aiScore;
    if (!submission.quizResults || !questions) return 0;
    const mcqs = questions.filter(q => q.type === 'MCQ' || !q.type);
    if (mcqs.length === 0) return 0;
    let correct = 0;
    mcqs.forEach(q => {
      if (submission.quizResults![q.id] === q.correctIndex) correct++;
    });
    return Math.round((correct / mcqs.length) * 100);
  };

  const isAllQuestionsAnswered = () => {
    if (!activeMaterial?.questions) return false;
    return activeMaterial.questions.every(q => {
      const ans = quizAnswers[q.id];
      if (q.type === 'OPEN') return ans && ans.toString().trim() !== '';
      return ans !== undefined;
    });
  };

  const filteredMaterials = activeClass?.materials.filter(m => {
    const isOwner = activeClass?.teacherId === user.id;
    if (isOwner) return true;
    if (m.type === 'MESSAGE' && m.targetStudentIds) {
      return m.targetStudentIds.includes(user.id);
    }
    return true;
  }) || [];

  const handleWorkspaceFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const base64Data = base64String.split(',')[1];
        const newAttachment = {
            name: file.name,
            mimeType: file.type,
            data: base64Data
        };
        setDraftMaterial(prev => ({
            ...prev,
            teacherAttachments: [...(prev.teacherAttachments || []), newAttachment]
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTestPrepClick = () => {
    if (!activeClass || !activeMaterial) return;
    onStartTestPrep(
        activeClass.subject,
        activeClass.grade,
        activeMaterial.title,
        3 // Default 3 days prep
    );
  };

  if (activeMaterial) {
    const isTest = activeMaterial.type === 'TEST';
    const isAssignment = activeMaterial.type === 'ASSIGNMENT';
    const isUpcoming = activeMaterial.type === 'UPCOMING_TEST';
    const isMessage = activeMaterial.type === 'MESSAGE';
    const mySubmission = activeMaterial.submissions?.find(s => s.studentId === user.id);

    return (
      <div className="max-w-6xl mx-auto p-4 md:p-8 animate-fade-in no-print text-right" dir="rtl">
        <button onClick={() => { setActiveMaterial(null); setViewingSubmission(null); setAssignmentAnswer(''); }} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6 font-bold group">
          <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          <span>חזרה לכיתה</span>
        </button>

        <div className="bg-white rounded-[2.5rem] shadow-xl border border-gray-100 min-h-[500px] flex flex-col overflow-hidden">
          <div className={`p-8 md:p-12 relative text-white ${isUpcoming ? 'bg-orange-500' : isTest ? 'bg-indigo-600' : isMessage ? 'bg-purple-600' : 'bg-gray-900'}`}>
             <h2 className="text-3xl md:text-4xl font-black">{activeMaterial.title}</h2>
             <p className="text-white/70 font-bold mt-2 uppercase tracking-widest text-xs">
                {isTest ? 'מבחן כיתתי' : isUpcoming ? 'התראה על מבחן' : isMessage ? 'הודעה מהמורה' : isAssignment ? 'מטלת הגשה' : 'חומר לימודי'}
             </p>
             
             <div className="flex gap-2 mt-8 overflow-x-auto no-scrollbar">
                {!isTest && <button onClick={() => { setActiveSubTab('SUMMARY'); setViewingSubmission(null); }} className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeSubTab === 'SUMMARY' ? 'bg-white text-gray-900' : 'bg-white/10 text-white'}`}>
                    {isAssignment ? 'הסבר והוראות' : 'תוכן'}
                </button>}
                {isTest && !isTeacher && <button onClick={() => { setActiveSubTab('QUIZ'); setViewingSubmission(null); }} className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeSubTab === 'QUIZ' ? 'bg-white text-gray-900' : 'bg-white/10 text-white'}`}>ביצוע המבחן</button>}
                {isTeacher && isTest && <button onClick={() => { setActiveSubTab('SUBMISSIONS'); setViewingSubmission(null); }} className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeSubTab === 'SUBMISSIONS' ? 'bg-white text-gray-900' : 'bg-white/10 text-white'}`}>הגשות ({activeMaterial.submissions?.length || 0})</button>}
             </div>
          </div>

          <div className="p-6 md:p-10 flex-1 bg-gray-50/30 overflow-y-auto">
             {viewingSubmission ? (
                <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
                    <div className="flex items-center justify-between bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                        <div className="flex items-center gap-4">
                            <button onClick={() => setViewingSubmission(null)} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-all"><ArrowRight size={20} /></button>
                            <div>
                                <h3 className="text-xl font-black text-gray-900">{viewingSubmission.studentName}</h3>
                                <p className="text-xs text-gray-400 font-bold uppercase">{new Date(viewingSubmission.timestamp).toLocaleString()}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-6">
                            <div className="text-center">
                                <span className="text-[10px] font-black text-gray-400 uppercase block mb-1">ציון סופי</span>
                                <span className="text-3xl font-black text-indigo-600">{calculateScore(viewingSubmission, activeMaterial.questions || [])}</span>
                            </div>
                            <button 
                                onClick={handleSaveTeacherGrades}
                                className="bg-primary text-white px-6 py-3 rounded-2xl font-black shadow-lg hover:bg-blue-600 transition-all flex items-center gap-2"
                            >
                                <Save size={18} />
                                <span>שמור ציונים</span>
                            </button>
                        </div>
                    </div>

                    <div className="space-y-6">
                        {isAssignment ? (
                           <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
                                <h4 className="text-[10px] font-black text-gray-400 uppercase mb-4 tracking-widest">תשובת התלמיד</h4>
                                <div className="p-6 bg-gray-50 rounded-2xl text-lg leading-relaxed text-gray-800 whitespace-pre-wrap border border-gray-100">
                                    {viewingSubmission.assignmentText || "לא הוזן טקסט."}
                                </div>
                           </div>
                        ) : (
                            activeMaterial.questions?.map((q, i) => {
                                const studentAns = viewingSubmission.quizResults?.[q.id];
                                
                                return (
                                    <div key={q.id} className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm relative">
                                        <div className="flex items-center justify-between mb-6">
                                            <div className="flex items-center gap-3">
                                                <span className="bg-gray-100 text-gray-400 w-8 h-8 rounded-full flex items-center justify-center font-black text-xs">{i+1}</span>
                                                <span className={`font-black text-[10px] uppercase tracking-widest px-2 py-0.5 rounded ${q.type === 'OPEN' ? 'text-purple-600 bg-purple-50' : 'text-indigo-500 bg-indigo-50'}`}>
                                                    {q.type === 'OPEN' ? 'שאלה פתוחה' : 'שאלה אמריקאית'}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-3 bg-blue-50 px-4 py-2 rounded-xl">
                                                <span className="text-[10px] font-black text-blue-600 uppercase">ציון:</span>
                                                <input 
                                                    type="number" 
                                                    min="0" 
                                                    max="100" 
                                                    value={editingGrades[q.id] ?? viewingSubmission.teacherGrades?.[q.id] ?? ''}
                                                    onChange={(e) => setEditingGrades({...editingGrades, [q.id]: parseInt(e.target.value)})}
                                                    className="w-16 bg-transparent border-none outline-none font-black text-blue-800 text-center"
                                                    placeholder="---"
                                                />
                                            </div>
                                        </div>
                                        <h4 className="text-lg font-bold mb-6"><LatexRenderer text={q.text} /></h4>
                                        <div className="p-4 rounded-xl font-bold text-sm bg-gray-50 text-gray-800 border-gray-100 border">
                                            {q.type === 'MCQ' ? (q.options[studentAns] || 'לא ענה') : (studentAns || 'לא ענה')}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
             ) : (
                <>
                    {activeSubTab === 'SUMMARY' && !isTest && (
                        <div className={`max-w-6xl mx-auto gap-8 ${isAssignment ? 'grid lg:grid-cols-2' : 'flex flex-col'}`}>
                            {/* Column 1: Instructions/Explanation */}
                            <div className="bg-white p-8 md:p-10 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col h-full overflow-hidden">
                                <div className="flex items-center gap-3 mb-6 text-gray-400 border-b border-gray-50 pb-4">
                                    <div className="bg-indigo-50 p-2 rounded-xl text-indigo-500"><Info size={20}/></div>
                                    <h3 className="font-black text-sm uppercase tracking-widest">
                                        {isUpcoming ? 'פרטי המבחן' : 'הסבר והוראות'}
                                    </h3>
                                </div>
                                <div className="flex-1 overflow-y-auto pr-2 no-scrollbar">
                                    {isUpcoming && activeMaterial.testDate && (
                                        <div className="mb-8 p-6 bg-orange-50 border-2 border-orange-100 rounded-[2rem] flex items-center gap-4">
                                            <div className="bg-white p-3 rounded-2xl text-orange-500 shadow-sm"><Calendar size={24} /></div>
                                            <div>
                                                <p className="text-[10px] font-black text-orange-400 uppercase tracking-widest">מועד המבחן המתוכנן</p>
                                                <p className="text-xl font-black text-orange-900">{new Date(activeMaterial.testDate).toLocaleDateString('he-IL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm mb-8">
                                        <LatexRenderer text={activeMaterial.content || (isUpcoming ? "אין הנחיות נוספות למבחן זה." : "תוכן לא נמצא.")} />
                                    </div>

                                    {activeMaterial.teacherAttachments && activeMaterial.teacherAttachments.length > 0 && (
                                        <div className="mt-8 pt-8 border-t border-gray-100 space-y-4">
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">קבצים מצורפים:</span>
                                            <div className="grid gap-3">
                                                {activeMaterial.teacherAttachments.map((f, i) => (
                                                    <a key={i} href={`data:${f.mimeType};base64,${f.data}`} download={f.name} className="flex items-center justify-between p-4 bg-blue-50/30 rounded-2xl border border-blue-100 hover:border-blue-500 transition-all shadow-sm group">
                                                        <span className="text-sm font-bold truncate group-hover:text-blue-700">{f.name}</span>
                                                        <FileDown size={18} className="text-blue-500" />
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {isUpcoming && !isTeacher && (
                                      <div className="mt-10 pt-10 border-t border-gray-100 flex flex-col items-center gap-6">
                                        <div className="text-center">
                                            <h4 className="text-lg font-black text-gray-800 mb-2">רוצה להגיע מוכן ב-100%?</h4>
                                            <p className="text-sm text-gray-500 font-medium">המורה הדיגיטלי בנה עבורך תוכנית אישית לשיפור הציונים</p>
                                        </div>
                                        <button 
                                            onClick={handleTestPrepClick}
                                            className="bg-gradient-to-r from-orange-500 to-red-600 text-white px-12 py-5 rounded-[2rem] font-black text-xl shadow-xl hover:shadow-orange-200 hover:-translate-y-1 transition-all flex items-center gap-3 group"
                                        >
                                            <Sparkles size={24} className="group-hover:rotate-12 transition-transform" />
                                            <span>לחץ להכנה למבחן עכשיו</span>
                                        </button>
                                      </div>
                                    )}
                                </div>
                            </div>

                            {/* Column 2: Student Submission (Only for assignments) */}
                            {isAssignment && !isTeacher && (
                                <div className="bg-white p-8 md:p-10 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col h-full animate-fade-in">
                                    <div className="flex items-center gap-3 mb-6 text-primary border-b border-blue-50 pb-4">
                                        <div className="bg-blue-50 p-2 rounded-xl"><Edit3 size={20}/></div>
                                        <h3 className="font-black text-sm uppercase tracking-widest">התשובה שלך</h3>
                                    </div>

                                    {mySubmission ? (
                                        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-green-50/50 rounded-3xl border-2 border-dashed border-green-200">
                                            <div className="bg-white p-4 rounded-full shadow-lg text-green-500 mb-6"><CheckCircle2 size={48} /></div>
                                            <h4 className="text-2xl font-black text-green-800 mb-2">המטלה הוגשה בהצלחה!</h4>
                                            <p className="text-green-600 font-bold max-w-xs">המורה קיבל את תשובתך ויעדכן את הציון בקרוב.</p>
                                            <div className="mt-8 p-4 bg-white/80 rounded-2xl text-right w-full text-xs text-gray-500 italic max-h-40 overflow-y-auto">
                                                <p className="font-bold mb-1 border-b pb-1">התשובה שנשלחה:</p>
                                                {mySubmission.assignmentText}
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <textarea 
                                                value={assignmentAnswer}
                                                onChange={(e) => setAssignmentAnswer(e.target.value)}
                                                className="w-full flex-1 p-6 bg-gray-50 border-2 border-gray-100 rounded-3xl outline-none focus:bg-white focus:border-primary transition-all font-medium text-right mb-6 resize-none shadow-inner text-lg leading-relaxed"
                                                placeholder="הקלד כאן את הפתרון שלך בצורה מפורטת..."
                                            />
                                            <button 
                                                onClick={handleAssignmentSubmit}
                                                disabled={!assignmentAnswer.trim()}
                                                className="w-full bg-gray-900 text-white py-5 rounded-2xl font-black shadow-lg hover:bg-black transition-all flex items-center justify-center gap-3 disabled:opacity-30 transform hover:-translate-y-1"
                                            >
                                                <Send size={20} />
                                                <span>הגש מטלה למורה</span>
                                            </button>
                                        </>
                                    )}
                                </div>
                            )}

                            {/* Teachers view of submissions in assignment mode */}
                            {isAssignment && isTeacher && (
                                <div className="bg-white p-8 md:p-10 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col h-full">
                                    <div className="flex items-center gap-3 mb-6 text-emerald-500 border-b border-emerald-50 pb-4">
                                        <div className="bg-emerald-50 p-2 rounded-xl"><Users size={20}/></div>
                                        <h3 className="font-black text-sm uppercase tracking-widest">רשימת הגשות ({activeMaterial.submissions?.length || 0})</h3>
                                    </div>
                                    <div className="flex-1 space-y-4 overflow-y-auto pr-2 no-scrollbar">
                                        {activeMaterial.submissions && activeMaterial.submissions.length > 0 ? (
                                            activeMaterial.submissions.map((s, idx) => (
                                                <button 
                                                    key={idx} 
                                                    onClick={() => { setViewingSubmission(s); setEditingGrades(s.teacherGrades || {}); }}
                                                    className="w-full p-4 bg-gray-50 hover:bg-white hover:shadow-md border border-gray-100 rounded-2xl transition-all text-right flex items-center justify-between group"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center font-black text-sm shadow-sm">{s.studentName[0]}</div>
                                                        <div>
                                                            <span className="text-sm font-black block">{s.studentName}</span>
                                                            <span className="text-[10px] text-gray-400 font-bold uppercase">{new Date(s.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {s.aiScore !== undefined && <span className="bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded text-[10px] font-black">ציון: {s.aiScore}</span>}
                                                        <ChevronLeft size={16} className="text-gray-300 group-hover:text-emerald-500 transition-colors" />
                                                    </div>
                                                </button>
                                            ))
                                        ) : (
                                            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-gray-300">
                                                <Clock size={48} className="opacity-20 mb-4" />
                                                <p className="font-bold">טרם הוגשו תשובות.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {activeSubTab === 'QUIZ' && isTest && !isTeacher && (
                        <div className="max-w-3xl mx-auto space-y-8 pb-10">
                        {mySubmission || quizFinished ? (
                            <div className="bg-white p-12 rounded-[3rem] text-center border-2 border-green-500 shadow-xl animate-fade-in">
                                <Trophy size={64} className="mx-auto mb-6 text-yellow-400" />
                                <h3 className="text-3xl font-black mb-4">המבחן הוגש!</h3>
                                <div className="space-y-4 mb-8">
                                    <p className="text-gray-500 font-bold text-xl">
                                        {mySubmission?.teacherGrades ? 'הציון שנתן המורה למבחן:' : 'הציון הסופי שלך:'}
                                    </p>
                                    <div className="text-6xl font-black text-indigo-600">
                                        {quizScore ?? (mySubmission?.aiScore ?? 0)}
                                    </div>
                                    {!mySubmission?.teacherGrades && !activeMaterial.autoGradeByAI && (
                                        <p className="text-sm text-gray-400 font-bold">המורה טרם הזין ציונים ידניים.</p>
                                    )}
                                </div>
                                <button onClick={() => setActiveMaterial(null)} className="mt-12 bg-gray-900 text-white px-12 py-4 rounded-2xl font-black shadow-lg">חזרה לכיתה</button>
                            </div>
                        ) : (
                            <>
                                {activeMaterial.questions?.map((q, i) => (
                                <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                                    <h4 className="text-xl font-bold mb-6 flex gap-3"><span className="text-gray-300">{i+1}.</span><LatexRenderer text={q.text} /></h4>
                                    
                                    {q.type === 'OPEN' ? (
                                        <div className="space-y-2">
                                        <textarea 
                                            value={quizAnswers[q.id] || ''} 
                                            onChange={(e) => setQuizAnswers({...quizAnswers, [q.id]: e.target.value})}
                                            placeholder="כתוב את תשובתך כאן..."
                                            className="w-full min-h-[150px] p-5 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-primary focus:bg-white transition-all outline-none font-medium text-right shadow-inner"
                                        />
                                        <p className="text-xs text-gray-400 font-bold">* שאלה זו תיבדק {activeMaterial.autoGradeByAI ? 'ע"י בינה מלאכותית' : 'ע"י המורה'}</p>
                                        </div>
                                    ) : (
                                        <div className="grid gap-3">
                                        {q.options.map((opt, oi) => (
                                            <button key={oi} onClick={() => setQuizAnswers({...quizAnswers, [q.id]: oi})} className={`p-4 rounded-2xl border-2 text-right transition-all font-bold ${quizAnswers[q.id] === oi ? 'border-primary bg-blue-50 text-primary' : 'border-gray-50 hover:bg-gray-50'}`}>
                                                <LatexRenderer text={opt} />
                                            </button>
                                        ))}
                                        </div>
                                    )}
                                </div>
                                ))}
                                <button 
                                disabled={!isAllQuestionsAnswered() || isGrading} 
                                onClick={handleStudentSubmit} 
                                className="w-full bg-gray-900 text-white py-6 rounded-3xl font-black text-xl shadow-xl hover:bg-black disabled:opacity-30 flex items-center justify-center gap-3 transform hover:-translate-y-1 transition-all"
                                >
                                {isGrading ? (
                                    <>
                                    <Loader2 className="animate-spin" size={24} />
                                    <span>מנתח ומגיש למורה...</span>
                                    </>
                                ) : (
                                    'הגש מבחן למורה'
                                )}
                                </button>
                            </>
                        )}
                        </div>
                    )}

                    {activeSubTab === 'SUBMISSIONS' && isTeacher && (
                        <div className="max-w-4xl mx-auto space-y-4">
                        <h3 className="text-2xl font-black mb-6">הגשות תלמידים</h3>
                        {activeMaterial.submissions?.length === 0 ? (
                            <div className="text-center py-20 bg-white rounded-[2rem] border-2 border-dashed border-gray-200 text-gray-400 font-bold flex flex-col items-center gap-4">
                                <Clock size={48} className="opacity-20" />
                                <p>טרם התקבלו הגשות.</p>
                            </div>
                        ) : (
                            <div className="grid gap-4">
                                {activeMaterial.submissions?.map((s, i) => (
                                    <div key={i} className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-all group">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center font-black text-blue-600 text-xl shadow-sm">{s.studentName[0]}</div>
                                            <div>
                                                <h4 className="font-black text-gray-900">{s.studentName}</h4>
                                                <p className="text-xs text-gray-400 font-bold uppercase tracking-tighter">{new Date(s.timestamp).toLocaleString()}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-6">
                                            <div className="text-left">
                                                <span className="text-[10px] font-black text-gray-400 uppercase block mb-1">
                                                    ציון סופי {s.teacherGrades ? '(מורה)' : '(AI)'}
                                                </span>
                                                <span className="text-2xl font-black text-indigo-600">{calculateScore(s, activeMaterial.questions || [])}</span>
                                            </div>
                                            <button 
                                                onClick={() => { setViewingSubmission(s); setEditingGrades(s.teacherGrades || {}); }}
                                                className="p-4 bg-gray-50 rounded-2xl hover:bg-primary hover:text-white transition-all text-gray-400 group-hover:bg-blue-50 group-hover:text-primary"
                                                title="בדוק מבחן"
                                            >
                                                <Edit3 size={20}/>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        </div>
                    )}
                </>
             )}
          </div>
        </div>
      </div>
    );
  }

  if (workspaceOpen) {
    const isTest = draftMaterial.type === 'TEST';
    const isSummary = draftMaterial.type === 'SUMMARY';
    const isAssignment = draftMaterial.type === 'ASSIGNMENT';
    const isMessage = draftMaterial.type === 'MESSAGE';
    const isUpcoming = draftMaterial.type === 'UPCOMING_TEST';

    const contentPlaceholder = {
      SUMMARY: "כתוב כאן את תוכן הסיכום הלימודי שיוצג לתלמידים...",
      TEST: "הוראות כלליות למבחן (למשל: משך זמן, חומר עזר מותר)...",
      ASSIGNMENT: "תאר את המטלה בפירוט ומה על התלמידים להגיש בסיומה...",
      UPCOMING_TEST: "פרטים נוספים על המבחן הקרוב (נושאים ממוקדים, חדר, ציוד נדרש)...",
      MESSAGE: "כתוב הודעה אישית או עדכון חשוב לכיתה..."
    }[draftMaterial.type || 'SUMMARY'];

    const contentLabel = {
      SUMMARY: "תוכן הסיכום",
      TEST: "הוראות למבחן",
      ASSIGNMENT: "תיאור המטלה",
      UPCOMING_TEST: "פרטי המבחן",
      MESSAGE: "תוכן ההודעה"
    }[draftMaterial.type || 'SUMMARY'];

    return (
      <div className="fixed inset-0 z-[100] bg-gray-50 flex flex-col animate-slide-up overflow-hidden text-right" dir="rtl">
        <div className="h-20 bg-white border-b border-gray-200 px-8 flex items-center justify-between shrink-0 shadow-sm z-10">
          <div className="flex items-center gap-6">
            <button onClick={() => setWorkspaceOpen(false)} className="p-2 hover:bg-gray-100 rounded-xl text-gray-400 transition-all"><X size={24} /></button>
            <div className="h-8 w-px bg-gray-200" />
            <div>
              <h2 className="font-black text-xl text-gray-900 leading-none">מרחב יצירת תוכן</h2>
              <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mt-1">{activeClass?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={handlePublish}
              disabled={!draftMaterial.title}
              className="bg-primary hover:bg-blue-600 disabled:opacity-30 text-white px-8 py-3 rounded-2xl font-black shadow-lg shadow-blue-200 transition-all flex items-center gap-2"
            >
              <Send size={18} />
              {isMessage ? 'שלח הודעה' : 'פרסם לכיתה'}
            </button>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Workspace Sidebar (ON THE RIGHT) */}
          <div className="w-80 bg-white border-l border-gray-200 overflow-y-auto p-6 space-y-8 no-scrollbar">
            <div className="space-y-4">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block pr-2">סוג התוכן</label>
              <div className="grid gap-2">
                {[
                  { id: 'SUMMARY', label: 'סיכום לימודי', icon: FileText, color: 'blue' },
                  { id: 'TEST', label: 'מבחן אינטראקטיבי', icon: ListChecks, color: 'indigo' },
                  { id: 'ASSIGNMENT', label: 'מטלה להגשה', icon: ClipboardList, color: 'emerald' },
                  { id: 'UPCOMING_TEST', label: 'התראה על מבחן', icon: BellRing, color: 'orange' },
                  { id: 'MESSAGE', label: 'הודעה לכיתה', icon: MessageSquare, color: 'purple' }
                ].map(t => (
                  <button 
                    key={t.id}
                    onClick={() => setDraftMaterial({...draftMaterial, type: t.id as MaterialType})}
                    className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-right ${draftMaterial.type === t.id ? `border-${t.color}-500 bg-${t.color}-50 text-${t.color}-700 shadow-sm` : 'border-gray-50 hover:border-gray-200 text-gray-500'}`}
                  >
                    <t.icon size={20} className={draftMaterial.type === t.id ? `text-${t.color}-500` : 'text-gray-300'} />
                    <span className="font-bold text-sm">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {isTest && (
               <div className="space-y-4 pt-4 border-t border-gray-100">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block pr-2">הגדרות בדיקה</label>
                  <div className="grid gap-2">
                     <button 
                        onClick={() => setDraftMaterial({...draftMaterial, autoGradeByAI: true})}
                        className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-right ${draftMaterial.autoGradeByAI ? 'border-primary bg-blue-50 text-primary' : 'border-gray-50 text-gray-400'}`}
                     >
                        <Sparkles size={16} />
                        <div className="text-xs font-bold text-right">
                           <p>ציון AI מיידי</p>
                           <p className="text-[9px] opacity-70">התלמיד יראה ציון מיד בסיום</p>
                        </div>
                     </button>
                     <button 
                        onClick={() => setDraftMaterial({...draftMaterial, autoGradeByAI: false})}
                        className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-right ${!draftMaterial.autoGradeByAI ? 'border-primary bg-blue-50 text-primary' : 'border-gray-50 text-gray-400'}`}
                     >
                        <UserCheck size={16} />
                        <div className="text-xs font-bold text-right">
                           <p>בדיקת מורה ידנית</p>
                           <p className="text-[9px] opacity-70">התלמיד יחכה לבדיקה שלך</p>
                        </div>
                     </button>
                  </div>
               </div>
            )}

            {(isTest || isAssignment || isUpcoming) && (
               <div className="space-y-4">
                 <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block pr-2">הגדרות זמן</label>
                 {isUpcoming ? (
                   <div className="space-y-2">
                      <span className="text-[10px] font-bold text-gray-500">תאריך המבחן</span>
                      <input type="date" value={draftMaterial.testDate} onChange={e => setDraftMaterial({...draftMaterial, testDate: e.target.value})} className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl font-bold outline-none focus:border-primary transition-all" />
                   </div>
                 ) : (
                   <div className="space-y-2">
                      <span className="text-[10px] font-bold text-gray-500">מועד הגשה סופי</span>
                      <input type="date" value={draftMaterial.dueDate} onChange={e => setDraftMaterial({...draftMaterial, dueDate: e.target.value})} className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl font-bold outline-none focus:border-primary transition-all" />
                   </div>
                 )}
               </div>
            )}

            {isMessage && (
               <div className="space-y-4 pt-4 border-t border-gray-100">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block pr-2">קבצים מצורפים</label>
                  <button 
                    onClick={() => workspaceFileInputRef.current?.click()}
                    className="w-full p-3 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl text-gray-500 hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2"
                  >
                    <Paperclip size={16} />
                    <span className="text-xs font-bold">צרף קובץ להודעה</span>
                  </button>
                  <input type="file" ref={workspaceFileInputRef} onChange={handleWorkspaceFileSelect} className="hidden" />
                  <div className="space-y-2">
                    {draftMaterial.teacherAttachments?.map((file, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 bg-blue-50 rounded-lg text-[10px] font-bold text-blue-700">
                        <span className="truncate flex-1 ml-2">{file.name}</span>
                        <button 
                          onClick={() => setDraftMaterial(prev => ({
                            ...prev,
                            teacherAttachments: prev.teacherAttachments?.filter((_, i) => i !== idx)
                          }))}
                          className="text-blue-300 hover:text-red-500"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
               </div>
            )}

            {isMessage && (
               <div className="space-y-4">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block pr-2">נמענים</label>
                  <div className="flex gap-2">
                     <button onClick={() => setMessageRecipientMode('ALL')} className={`flex-1 py-2 text-xs font-bold rounded-lg border-2 transition-all ${messageRecipientMode === 'ALL' ? 'bg-purple-100 border-purple-500 text-purple-700' : 'bg-gray-50 text-gray-400 border-transparent'}`}>כולם</button>
                     <button onClick={() => setMessageRecipientMode('SPECIFIC')} className={`flex-1 py-2 text-xs font-bold rounded-lg border-2 transition-all ${messageRecipientMode === 'SPECIFIC' ? 'bg-purple-100 border-purple-500 text-purple-700' : 'bg-gray-50 text-gray-400 border-transparent'}`}>בחירה</button>
                  </div>
                  {messageRecipientMode === 'SPECIFIC' && (
                     <div className="bg-gray-50 p-4 rounded-xl space-y-2 max-h-40 overflow-y-auto border border-gray-100">
                        {activeClass?.studentIds?.map((id, idx) => (
                           <label key={id} className="flex items-center gap-2 cursor-pointer">
                              <input 
                                 type="checkbox" 
                                 checked={draftMaterial.targetStudentIds?.includes(id)}
                                 onChange={(e) => {
                                    const current = draftMaterial.targetStudentIds || [];
                                    const next = e.target.checked ? [...current, id] : current.filter(x => x !== id);
                                    setDraftMaterial({...draftMaterial, targetStudentIds: next});
                                 }}
                                 className="accent-purple-600"
                              />
                              <span className="text-xs font-bold text-gray-700">{activeClass.students?.[idx]}</span>
                           </label>
                        ))}
                     </div>
                  )}
               </div>
            )}

            {!isAssignment && !isMessage && !isUpcoming && (
               <div className="space-y-4 pt-4 border-t border-gray-100">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block pr-2">עזרים חכמים (AI)</label>
                  
                  {isTest && (
                     <div className="grid grid-cols-2 gap-2 mb-3">
                        <div>
                           <span className="text-[9px] font-bold text-gray-400 block mb-1">שאלות אמריקאיות</span>
                           <input type="number" min="0" max="10" value={aiMcqCount} onChange={e => setAiMcqCount(parseInt(e.target.value))} className="w-full p-2 bg-gray-50 border rounded-lg text-xs font-bold" />
                        </div>
                        <div>
                           <span className="text-[9px] font-bold text-gray-400 block mb-1">שאלות פתוחות</span>
                           <input type="number" min="0" max="10" value={aiOpenCount} onChange={e => setAiOpenCount(parseInt(e.target.value))} className="w-full p-2 bg-gray-50 border rounded-lg text-xs font-bold" />
                        </div>
                     </div>
                  )}

                  <button 
                   onClick={async () => {
                     if (!draftMaterial.title) return;
                     setLoading(true);
                     try {
                       if (isTest) {
                         const qs = await generateQuestions(
                            activeClass?.subject!, 
                            activeClass?.grade!, 
                            draftMaterial.title, 
                            [], 
                            aiMcqCount + aiOpenCount, 
                            'MEDIUM',
                            aiMcqCount,
                            aiOpenCount
                         );
                         setDraftMaterial(prev => ({...prev, questions: qs}));
                       } else {
                         const content = await generateSummary(activeClass?.subject!, activeClass?.grade!, draftMaterial.title);
                         setDraftMaterial(prev => ({...prev, content}));
                       }
                     } finally { setLoading(false); }
                   }}
                   disabled={loading || !draftMaterial.title}
                   className="w-full p-4 rounded-2xl bg-gradient-to-br from-gray-900 to-black text-white font-black text-xs flex items-center justify-center gap-2 shadow-xl hover:-translate-y-1 transition-all disabled:opacity-20"
                  >
                    {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} className="text-yellow-400" />}
                    {loading ? 'מייצר...' : 'ייצר תוכן עם AI'}
                  </button>
               </div>
            )}
          </div>

          {/* Editor Surface */}
          <div className="flex-1 bg-gray-50 overflow-y-auto p-12 md:p-20 relative no-scrollbar">
            <div className="max-w-4xl mx-auto space-y-12 pb-32">
              <input 
                type="text" 
                value={draftMaterial.title}
                onChange={e => setDraftMaterial({...draftMaterial, title: e.target.value})}
                placeholder="כותרת..."
                className="w-full bg-transparent border-none text-5xl font-black text-gray-900 placeholder:text-gray-200 outline-none"
              />

              {isTest ? (
                <div className="space-y-8">
                  <div className="flex items-center justify-between px-2">
                    <h3 className="font-black text-gray-500 uppercase tracking-widest text-xs flex items-center gap-2"><ListChecks size={16}/> שאלות המבחן</h3>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setDraftMaterial({...draftMaterial, questions: [...(draftMaterial.questions || []), { id: `q-${Date.now()}`, text: '', options: ['', '', '', ''], correctIndex: 0, explanation: '', type: 'MCQ' }]})}
                        className="text-primary font-black text-xs flex items-center gap-1 hover:underline px-3 py-1 bg-blue-50 rounded-lg"
                      >
                        <Plus size={14}/> שאלה אמריקאית
                      </button>
                      <button 
                        onClick={() => setDraftMaterial({...draftMaterial, questions: [...(draftMaterial.questions || []), { id: `q-${Date.now()}`, text: '', options: [], correctIndex: 0, explanation: '', type: 'OPEN', modelAnswer: '' }]})}
                        className="text-purple-600 font-black text-xs flex items-center gap-1 hover:underline px-3 py-1 bg-purple-50 rounded-lg"
                      >
                        <Plus size={14}/> שאלה פתוחה
                      </button>
                    </div>
                  </div>
                  <div className="space-y-6">
                    {draftMaterial.questions?.map((q, i) => (
                      <div key={q.id} className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 relative group animate-fade-in">
                        <button onClick={() => setDraftMaterial({...draftMaterial, questions: draftMaterial.questions?.filter(item => item.id !== q.id)})} className="absolute top-6 left-6 text-gray-200 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><Trash2 size={20}/></button>
                        <div className="flex items-center gap-3 mb-6">
                          <span className="bg-gray-100 text-gray-400 w-8 h-8 rounded-full flex items-center justify-center font-black text-xs">{i+1}</span>
                          <span className={`font-black text-[10px] uppercase tracking-widest px-2 py-0.5 rounded ${q.type === 'OPEN' ? 'text-purple-600 bg-purple-50' : 'text-indigo-500 bg-indigo-50'}`}>
                            {q.type === 'OPEN' ? 'שאלה פתוחה' : 'שאלה אמריקאית'}
                          </span>
                        </div>
                        <textarea 
                          value={q.text}
                          onChange={e => {
                            const newQs = [...draftMaterial.questions!];
                            newQs[i].text = e.target.value;
                            setDraftMaterial({...draftMaterial, questions: newQs});
                          }}
                          placeholder="כתוב את השאלה כאן..."
                          className="w-full p-4 bg-gray-50 border-none rounded-xl font-bold text-lg mb-6 outline-none focus:ring-2 ring-primary/10 transition-all"
                        />
                        {q.type === 'OPEN' ? (
                          <div className="space-y-4">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block pr-2">תשובת מודל (אופציונלי)</label>
                            <textarea 
                              value={q.modelAnswer || ''}
                              onChange={e => {
                                const newQs = [...draftMaterial.questions!];
                                newQs[i].modelAnswer = e.target.value;
                                setDraftMaterial({...draftMaterial, questions: newQs});
                              }}
                              placeholder="מה התשובה המצופה מהתלמיד?"
                              className="w-full p-4 bg-blue-50/30 border-dashed border-2 border-blue-100 rounded-xl text-sm outline-none focus:bg-white transition-all"
                            />
                          </div>
                        ) : (
                          <div className="grid md:grid-cols-2 gap-4">
                            {q.options.map((opt, oi) => (
                              <div key={oi} className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${q.correctIndex === oi ? 'border-green-500 bg-green-50' : 'border-gray-50'}`}>
                                <input type="radio" checked={q.correctIndex === oi} onChange={() => {
                                  const newQs = [...draftMaterial.questions!];
                                  newQs[i].correctIndex = oi;
                                  setDraftMaterial({...draftMaterial, questions: newQs});
                                }} className="accent-green-600" radioGroup={`q-${q.id}`} />
                                <input value={opt} onChange={e => {
                                  const newQs = [...draftMaterial.questions!];
                                  newQs[i].options[oi] = e.target.value;
                                  setDraftMaterial({...draftMaterial, questions: newQs});
                                }} className="flex-1 bg-transparent border-none outline-none text-sm font-bold" placeholder={`אופציה ${oi+1}`} />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block pr-2">
                    {contentLabel}
                  </label>
                  <textarea 
                    value={draftMaterial.content}
                    onChange={e => setDraftMaterial({...draftMaterial, content: e.target.value})}
                    placeholder={contentPlaceholder}
                    className="w-full min-h-[400px] bg-white p-12 rounded-[3rem] shadow-xl border border-gray-100 outline-none focus:ring-4 ring-primary/5 transition-all text-xl leading-relaxed text-right placeholder:text-gray-100"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 animate-fade-in text-right" dir="rtl">
      {activeClass ? (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <button onClick={() => { setActiveClassId(null); setActiveMaterial(null); setViewingSubmission(null); }} className="p-4 bg-white hover:bg-gray-50 rounded-3xl border border-gray-100 shadow-sm transition-all group">
                   <ArrowRight size={24} className="group-hover:translate-x-1 transition-transform" />
                </button>
                <div>
                  <h2 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight">{activeClass.name}</h2>
                  <div className="flex items-center gap-2 justify-start mt-1 text-gray-400 font-bold text-sm">
                    {activeClass.teacherId === user.id && <span className="bg-blue-100 text-blue-600 px-2 py-0.5 rounded-md text-[10px] font-black uppercase">מצב מורה</span>}
                    <span>{activeClass.subject}</span>
                    <div className="w-1 h-1 bg-gray-300 rounded-full" />
                    <span>{activeClass.grade}</span>
                  </div>
                </div>
            </div>

            <div className="flex justify-center">
                <div className="bg-white p-1.5 rounded-3xl shadow-sm border border-gray-100 flex gap-1">
                    <button onClick={() => setActiveTab('MATERIALS')} className={`px-8 py-3 rounded-2xl text-sm font-black transition-all ${activeTab === 'MATERIALS' ? 'bg-gray-900 text-white shadow-xl' : 'text-gray-500 hover:bg-gray-50'}`}>חומרי למידה</button>
                    <button onClick={() => setActiveTab('CHAT')} className={`px-8 py-3 rounded-2xl text-sm font-black transition-all ${activeTab === 'CHAT' ? 'bg-gray-900 text-white shadow-xl' : 'text-gray-500 hover:bg-gray-50'}`}>דיון כיתתי</button>
                </div>
            </div>

            {activeTab === 'MATERIALS' ? (
              <div className="grid lg:grid-cols-3 gap-10">
                  <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between px-2">
                        <h3 className="text-xl font-black text-gray-800">חומרי למידה והודעות</h3>
                        {activeClass.teacherId === user.id && (
                           <button onClick={() => {
                              setDraftMaterial({type:'SUMMARY', title:'', content:'', questions:[], teacherAttachments:[], targetStudentIds: [], autoGradeByAI: true}); 
                              setWorkspaceOpen(true);
                           }} className="bg-primary text-white px-6 py-2.5 rounded-2xl text-sm font-black shadow-lg hover:bg-blue-600 transition-all flex items-center gap-2"><PlusCircle size={18}/> הוסף תוכן</button>
                        )}
                    </div>
                    <div className="grid gap-4">
                      {filteredMaterials.length > 0 ? filteredMaterials.map(m => (
                        <button key={m.id} onClick={() => { 
                          setActiveMaterial(m); 
                          const isTest = m.type === 'TEST';
                          const isOwner = activeClass.teacherId === user.id;
                          setActiveSubTab(isTest ? (isOwner ? 'SUBMISSIONS' : 'QUIZ') : 'SUMMARY'); 
                          setQuizAnswers({}); 
                          setQuizFinished(false); 
                          setQuizScore(null);
                          setViewingSubmission(null);
                          setAssignmentAnswer('');
                        }} className="w-full flex items-center justify-between p-6 bg-white rounded-[2rem] border border-gray-50 shadow-sm hover:shadow-md transition-all text-right">
                          <div className="flex items-center gap-5">
                            <div className={`p-4 rounded-2xl text-white ${m.type === 'TEST' ? 'bg-indigo-500' : m.type === 'SUMMARY' ? 'bg-blue-500' : m.type === 'MESSAGE' ? 'bg-purple-500' : m.type === 'ASSIGNMENT' ? 'bg-emerald-500' : 'bg-gray-500'}`}>
                              {m.type === 'TEST' ? <ListChecks size={22}/> : m.type === 'SUMMARY' ? <FileText size={22}/> : m.type === 'MESSAGE' ? <MessageSquare size={22}/> : <ClipboardList size={22}/>}
                            </div>
                            <div>
                              <h4 className="font-black text-gray-900 text-lg">{m.title}</h4>
                              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                 {m.type === 'TEST' ? 'מבחן' : m.type === 'SUMMARY' ? 'סיכום' : m.type === 'MESSAGE' ? 'הודעה' : m.type === 'ASSIGNMENT' ? 'מטלה' : m.type === 'UPCOMING_TEST' ? 'התראה' : 'תוכן'}
                              </p>
                            </div>
                          </div>
                          <ChevronLeft size={20} className="text-gray-300" />
                        </button>
                      )) : <div className="text-center py-20 bg-white/50 rounded-[2.5rem] border-2 border-dashed text-gray-400 font-bold">אין עדיין חומרים בכיתה זו.</div>}
                    </div>
                  </div>
                  <div className="space-y-6">
                    <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-gray-100">
                        <h3 className="text-lg font-black mb-6 flex items-center gap-3"><Users size={20} className="text-blue-500"/> מידע כיתתי</h3>
                        <div className="space-y-5">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-gray-400 font-bold">מורה</span>
                                <span className="font-black text-gray-800">{activeClass.teacherName}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-gray-400 font-bold">תלמידים רשומים</span>
                                <span className="font-black text-gray-800">{activeClass.studentsCount}</span>
                            </div>
                            {activeClass.teacherId === user.id && activeClass.students && activeClass.students.length > 0 && (
                               <div className="p-4 bg-gray-50 rounded-2xl space-y-2 max-h-40 overflow-y-auto no-scrollbar border border-gray-100">
                                  <span className="text-[10px] font-black text-gray-400 uppercase block mb-2">רשימת תלמידים</span>
                                  {activeClass.students.map((s, i) => <div key={i} className="text-xs font-bold text-gray-600 flex items-center gap-2"><div className="w-1 h-1 bg-blue-400 rounded-full"/>{s}</div>)}
                               </div>
                            )}
                            <div className="pt-4">
                                <span className="block text-[10px] font-black text-gray-400 uppercase text-center mb-3">קוד כיתה להצטרפות</span>
                                <div className="bg-gray-900 p-6 rounded-3xl flex items-center justify-between shadow-2xl" dir="ltr">
                                    <span className="text-white font-mono text-2xl font-black">{activeClass.id}</span>
                                    <button onClick={() => {navigator.clipboard.writeText(activeClass.id); alert('הקוד הועתק!');}} className="text-white/40 hover:text-white transition-colors"><Copy size={20}/></button>
                                </div>
                            </div>
                        </div>
                    </div>
                  </div>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto h-[600px] bg-white rounded-[3rem] shadow-2xl border border-gray-100 flex flex-col overflow-hidden animate-fade-in">
                <div className="bg-gray-900 p-6 text-white flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="bg-white/10 p-2 rounded-xl text-blue-400"><MessageSquare size={20}/></div>
                    <h3 className="font-black text-lg">דיון כיתתי</h3>
                  </div>
                  <div className="bg-white/10 px-3 py-1 rounded-full text-[10px] font-black">{activeClass.name}</div>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50/50 flex flex-col no-scrollbar">
                    {activeClass.messages && activeClass.messages.length > 0 ? (
                      activeClass.messages.map((msg) => (
                        <div key={msg.id} className={`flex flex-col max-w-[80%] ${msg.senderId === user.id ? 'self-end items-end' : 'self-start items-start'}`}>
                          <div className="flex items-center gap-2 mb-1 px-1">
                            <span className="text-[10px] font-black text-gray-400 uppercase">{msg.senderName}</span>
                            <span className="text-[9px] text-gray-300">{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                          </div>
                          <div className={`p-4 rounded-2xl shadow-sm border border-gray-100 text-sm font-bold leading-relaxed ${msg.senderId === user.id ? 'bg-primary text-white rounded-tr-none' : 'bg-white text-gray-800 rounded-tl-none'}`}>
                            {msg.text}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-gray-300">
                        <MessageSquare size={48} className="opacity-20 mb-4" />
                        <p className="font-black">אין עדיין הודעות בדיון זה.</p>
                        <p className="text-xs">תהיו הראשונים לכתוב!</p>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                </div>

                <div className="p-4 bg-white border-t border-gray-100 shrink-0">
                  <div className="flex gap-2 items-center bg-gray-50 rounded-2xl p-2 border border-gray-200 focus-within:ring-2 ring-primary/20 transition-all">
                    <textarea 
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                      placeholder="כתוב הודעה לכיתה..."
                      className="flex-1 bg-transparent border-none outline-none p-3 text-sm font-bold resize-none max-h-32"
                      rows={1}
                    />
                    <button 
                      onClick={handleSendMessage}
                      disabled={!chatInput.trim()}
                      className="p-3 bg-primary text-white rounded-xl hover:bg-blue-600 disabled:opacity-30 shadow-lg shadow-blue-200 transition-all"
                    >
                      <Send size={20} />
                    </button>
                  </div>
                </div>
              </div>
            )}
        </div>
      ) : (
        <div className="animate-fade-in pb-20">
            <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-16">
                <div className="max-w-2xl">
                    <h2 className="text-4xl md:text-5xl font-black text-gray-900 mb-4 tracking-tight">הכיתות שלי</h2>
                    <p className="text-xl text-gray-500 font-medium">נהלו את הלמידה המשותפת, צפו בחומרים והשתתפו בדיונים כיתתיים.</p>
                </div>
                <div className="flex gap-4 w-full md:w-auto shrink-0">
                    <button onClick={handleOpenCreateClass} className="flex-1 md:flex-none bg-gray-900 text-white px-10 py-5 rounded-3xl font-black shadow-xl hover:bg-black transition-all flex items-center justify-center gap-3 group"><Plus size={22} className="group-hover:rotate-90 transition-transform" /> יצירת כיתה</button>
                    <button onClick={() => setIsJoining(true)} className="flex-1 md:flex-none bg-white border-2 border-gray-100 text-gray-800 px-10 py-5 rounded-3xl font-black hover:bg-gray-50 transition-all flex items-center justify-center gap-3"><UserPlus size={22} /> הצטרפות לכיתה</button>
                </div>
            </div>

            {isCreating && (
                <div className="bg-white p-12 rounded-[3.5rem] shadow-2xl border border-gray-100 mb-16 animate-slide-up relative overflow-hidden">
                   <button onClick={() => setIsCreating(false)} className="absolute top-8 left-8 p-3 hover:bg-gray-100 rounded-2xl text-gray-400 z-10"><X size={24} /></button>
                   <h3 className="text-3xl font-black mb-10 flex items-center gap-4">הקמת כיתה חדשה</h3>
                   <div className="grid md:grid-cols-3 gap-6 mb-10">
                      <input type="text" value={newClassName} onChange={e => setNewClassName(e.target.value)} placeholder="שם הכיתה..." className="w-full p-5 bg-gray-50 border-2 border-gray-100 rounded-3xl font-black outline-none focus:border-primary transition-all"/>
                      <select value={newClassSubject} onChange={e => setNewClassSubject(e.target.value as Subject)} className="w-full p-5 bg-gray-50 border-2 border-gray-100 rounded-3xl font-black outline-none">{Object.values(Subject).map(s => <option key={s} value={s}>{s}</option>)}</select>
                      <select value={newClassGrade} onChange={e => setNewClassGrade(e.target.value as Grade)} className="w-full p-5 bg-gray-50 border-2 border-gray-100 rounded-3xl font-black outline-none">{Object.values(Grade).map(g => <option key={g} value={g}>{g}</option>)}</select>
                   </div>
                   <button onClick={handleCreateClass} className="w-full bg-primary text-white py-6 rounded-3xl font-black text-xl shadow-xl hover:bg-blue-600 transition-all">צור כיתה וקבל קוד מורה</button>
                </div>
            )}

            {isJoining && (
                <div className="bg-white p-12 rounded-[4rem] shadow-2xl border border-gray-100 mb-16 text-center max-w-2xl mx-auto relative animate-slide-up">
                   <button onClick={() => setIsJoining(false)} className="absolute top-8 left-8 p-3 hover:bg-gray-100 rounded-2xl text-gray-400"><X size={24} /></button>
                   <h3 className="text-3xl font-black mb-10 flex flex-col items-center gap-4"><UserPlus size={32}/> הצטרפות לכיתה</h3>
                   <div className="space-y-4 mb-10">
                        <label className="text-xs font-black text-gray-400 uppercase tracking-widest">הזן את הקוד שקיבלת מהמורה</label>
                        <input type="text" value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} placeholder="XXXXXX" className="w-full p-8 bg-gray-50 border-4 border-gray-100 rounded-[2.5rem] font-mono font-black text-6xl text-center text-primary outline-none focus:border-primary focus:bg-white transition-all" maxLength={8} />
                   </div>
                   <button onClick={handleJoinClass} className="w-full bg-gray-900 text-white py-6 rounded-3xl font-black text-2xl shadow-2xl hover:bg-black transition-all">הצטרף לכיתה עכשיו</button>
                </div>
            )}

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
                {myClassrooms.map(c => (
                    <button key={c.id} onClick={() => setActiveClassId(c.id)} className="group bg-white p-10 rounded-[3rem] shadow-sm border border-gray-100 hover:shadow-2xl hover:-translate-y-3 transition-all duration-500 text-right relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/30 rounded-bl-[5rem] -z-0 transition-transform group-hover:scale-110" />
                        <div className="relative z-10">
                            <div className="flex justify-between items-start mb-10">
                                <div className="bg-white p-5 rounded-[1.75rem] text-blue-600 shadow-xl group-hover:bg-blue-600 group-hover:text-white transition-all"><School size={32} /></div>
                                <span className="bg-gray-100 text-gray-500 px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest uppercase">{c.id}</span>
                            </div>
                            <h3 className="text-2xl font-black group-hover:text-blue-600 transition-colors mb-3 leading-tight min-h-[3rem]">{c.name}</h3>
                            <div className="flex items-center gap-3 text-sm font-bold text-gray-400 mb-10"><span>{c.subject}</span><div className="w-1 h-1 bg-gray-300 rounded-full" /><span>{c.grade}</span></div>
                            <div className="flex items-center justify-between pt-8 border-t border-gray-100">
                                <div className="flex items-center text-[11px] font-black text-gray-400"><Users size={14} className="ml-1" /> {c.studentsCount} תלמידים</div>
                                <div className="flex items-center gap-1 text-sm font-black text-blue-600 group-hover:translate-x-8 transition-transform"><span>כניסה</span><ChevronLeft size={20} /></div>
                            </div>
                        </div>
                    </button>
                ))}
            </div>
        </div>
      )}
    </div>
  );
};

export default ClassroomView;
