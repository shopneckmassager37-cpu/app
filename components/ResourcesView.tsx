
import React, { useEffect, useState } from 'react';
import { Subject, Grade, StudyTopic, PracticeConfig, LessonPlan } from '../types.ts';
import { getStudyTopics, generateSummary } from '../services/geminiService.ts';
import LatexRenderer from './LatexRenderer.tsx';
import { 
  FileText, CheckSquare, Loader2, ChevronRight, X, Copy, Check, 
  ArrowLeft, Search, Sparkles, MessageCircleQuestion, Target, 
  Clock, List, Lightbulb, BookOpen, Users, Zap, Printer,
  // Added missing icons
  ArrowRight, Info
} from 'lucide-react';

interface ResourcesViewProps {
  subject: Subject;
  grade: Grade;
  onStartTest: (config: PracticeConfig) => void;
  onSummaryGenerated: (title: string, content: string) => void;
  onAskAI: (question: string) => void;
  initialSummaryToOpen?: {title: string, content: string, type?: 'SUMMARY' | 'LESSON_PLAN'} | null;
}

const LOADING_MESSAGES = [
    "קורא את כל החומר הלימודי...",
    "מסכם עבורך את הנקודות החשובות...",
    "מנסח הסברים ברורים...",
    "בודק עובדות היסטוריות...",
    "מארגן את המידע בצורה נוחה...",
    "מכין לך סיכום מעולה..."
];

const ResourcesView: React.FC<ResourcesViewProps> = ({ 
  subject, 
  grade, 
  onStartTest, 
  onSummaryGenerated,
  onAskAI,
  initialSummaryToOpen
}) => {
  const [topics, setTopics] = useState<{summaries: StudyTopic[], tests: StudyTopic[]}>({ summaries: [], tests: [] });
  const [selectedContent, setSelectedContent] = useState<{title: string, content: string, type: 'SUMMARY' | 'LESSON_PLAN'} | null>(null);
  const [loadingContent, setLoadingContent] = useState(false);
  const [customTopic, setCustomTopic] = useState('');
  const [loadingMsgIndex, setLoadingMsgIndex] = useState(0);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    let interval: any;
    if (loadingContent) {
      setLoadingMsgIndex(0);
      interval = setInterval(() => {
         setLoadingMsgIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [loadingContent]);

  useEffect(() => {
    const fetchTopics = async () => {
      try {
        const data = await getStudyTopics(subject, grade);
        setTopics(data);
      } catch (err) {
        console.error("Failed to fetch topics:", err);
      }
    };
    fetchTopics();
  }, [subject, grade]);

  useEffect(() => {
    if (initialSummaryToOpen) {
      setSelectedContent({
        title: initialSummaryToOpen.title,
        content: initialSummaryToOpen.content,
        type: initialSummaryToOpen.type || 'SUMMARY'
      });
    }
  }, [initialSummaryToOpen]);

  const handleSummaryClick = async (topicTitle: string) => {
    if (!topicTitle.trim()) return;
    
    setLoadingContent(true);
    setSelectedContent({ title: topicTitle, content: '', type: 'SUMMARY' });
    
    try {
      const content = await generateSummary(subject, grade, topicTitle);
      onSummaryGenerated(topicTitle, content);
      setSelectedContent({ title: topicTitle, content, type: 'SUMMARY' });
    } catch (err) {
      console.error(err);
      setSelectedContent(null);
      alert("מצטערים, אירעה שגיאה בייצור הסיכום.");
    } finally {
      setLoadingContent(false);
      setCustomTopic('');
    }
  };

  const handleCloseContent = () => {
    setSelectedContent(null);
  };

  const handleCopyToClipboard = async () => {
    if (!selectedContent) return;
    try {
      const textToCopy = `${selectedContent.title}\n\n${selectedContent.content}`;
      await navigator.clipboard.writeText(textToCopy);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy!", err);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const renderLessonPlan = (content: string) => {
    try {
      // Try to parse JSON if it's a structural lesson plan
      let plan: LessonPlan;
      if (content.trim().startsWith('{')) {
        plan = JSON.parse(content);
      } else {
        // Fallback for plain text lesson plans
        return <LatexRenderer text={content} />;
      }

      return (
        <div className="space-y-12 animate-fade-in pb-10">
          <div className="bg-primary/5 p-8 rounded-[2rem] border border-primary/10">
            <h4 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3">
              <Target className="text-primary" /> מטרות לימודיות
            </h4>
            <div className="space-y-3">
              {plan.objectives.map((obj, i) => (
                <div key={i} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm font-bold text-gray-700 flex items-center gap-3">
                  <div className="w-6 h-6 bg-blue-50 text-primary rounded-full flex items-center justify-center text-xs">{i+1}</div>
                  {obj}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
            <h4 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3">
              <Lightbulb className="text-yellow-500" /> פתיחה והקדמה
            </h4>
            <div className="text-lg leading-relaxed text-gray-700 italic border-r-4 border-yellow-100 pr-6 py-2">
              <LatexRenderer text={plan.introduction} />
            </div>
          </div>

          <div>
            <h4 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3">
              <BookOpen className="text-indigo-500" /> גוף השיעור (תוכן עיוני)
            </h4>
            <div className="bg-white p-10 rounded-[2.5rem] shadow-sm border border-gray-100 leading-relaxed text-gray-700 text-lg">
              <LatexRenderer text={plan.mainContent} />
            </div>
          </div>

          <div className="bg-emerald-50/50 p-8 rounded-[2.5rem] border border-emerald-100">
            <h4 className="text-xl font-black text-emerald-900 mb-6 flex items-center gap-3">
              <Users className="text-emerald-600" /> פעילות חוויתית / קבוצתית
            </h4>
            <p className="text-lg text-emerald-800 leading-relaxed font-medium">
              <LatexRenderer text={plan.activity} />
            </p>
          </div>

          <div>
            <h4 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3">
              <Zap className="text-purple-500" /> סיכום ודיון
            </h4>
            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 text-gray-700 font-medium">
              <LatexRenderer text={plan.summary} />
            </div>
          </div>

          <div className="pt-8 border-t border-gray-200">
            <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">ציוד וחומרים נדרשים</h4>
            <div className="flex flex-wrap gap-2">
              {plan.resourcesNeeded.map((r, i) => (
                <span key={i} className="bg-gray-100 text-gray-600 px-4 py-2 rounded-xl text-sm font-bold">{r}</span>
              ))}
            </div>
          </div>
        </div>
      );
    } catch (e) {
      return <LatexRenderer text={content} />;
    }
  };

  if (selectedContent) {
    return (
      <div className="animate-fade-in pb-20">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-8 no-print">
            <button onClick={handleCloseContent} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 font-bold group">
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              <span>חזרה לרשימת הנושאים</span>
            </button>
            <div className="flex gap-2">
              <button onClick={handleCopyToClipboard} className="p-3 bg-white border border-gray-200 rounded-xl text-gray-400 hover:text-primary transition-all shadow-sm">
                {isCopied ? <Check size={20} className="text-green-500" /> : <Copy size={20} />}
              </button>
              <button onClick={() => window.print()} className="bg-gray-900 text-white px-6 py-2.5 rounded-xl font-black text-sm shadow-lg hover:bg-black transition-all flex items-center gap-2">
                <Printer size={18} />
                <span>הדפס</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-gray-100 summary-print-container">
            <div className={`p-10 md:p-14 text-white ${selectedContent.type === 'LESSON_PLAN' ? 'bg-indigo-600' : 'bg-primary'}`}>
              <div className="inline-flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full text-[10px] font-black uppercase mb-4">
                {selectedContent.type === 'LESSON_PLAN' ? <Zap size={14} /> : <FileText size={14} />}
                <span>{selectedContent.type === 'LESSON_PLAN' ? 'מערך שיעור AI' : 'סיכום לימודי AI'}</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-black mb-4 leading-tight">{selectedContent.title}</h2>
              <p className="text-white/70 font-bold">{subject} • {grade}</p>
            </div>
            
            <div id="summary-to-print" className="p-10 md:p-16 bg-gray-50/30">
              {loadingContent ? (
                <div className="py-20 flex flex-col items-center justify-center text-center">
                  <Loader2 className="animate-spin text-primary mb-6" size={48} />
                  <p className="text-xl font-black text-gray-900 mb-2">מייצר את התוכן עבורך...</p>
                  <p className="text-gray-500 font-medium">{LOADING_MESSAGES[loadingMsgIndex]}</p>
                </div>
              ) : (
                <div className="animate-fade-in">
                  {selectedContent.type === 'LESSON_PLAN' ? renderLessonPlan(selectedContent.content) : <LatexRenderer text={selectedContent.content} />}
                  
                  <div className="mt-16 pt-10 border-t border-gray-200 no-print">
                    <div className="bg-blue-50/50 p-8 rounded-[2.5rem] border border-blue-100 flex flex-col md:flex-row items-center justify-between gap-6">
                       <div className="flex items-center gap-4 text-right">
                          <div className="bg-white p-3 rounded-2xl text-primary shadow-sm"><CheckSquare size={24} /></div>
                          <div>
                             <h4 className="font-black text-gray-900">מוכן לבחון את הידע?</h4>
                             <p className="text-sm text-gray-500 font-medium">ייצר מבחן תרגול המבוסס בדיוק על הסיכום הזה.</p>
                          </div>
                       </div>
                       <button 
                        onClick={() => onStartTest({ count: 10, mode: 'TEST', difficulty: 'MEDIUM', topic: selectedContent.title })}
                        className="bg-primary text-white px-8 py-3 rounded-2xl font-black shadow-lg hover:bg-blue-600 transition-all whitespace-nowrap"
                       >
                         התחל מבחן עכשיו
                       </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in pb-20 max-w-6xl mx-auto">
      <div className="grid lg:grid-cols-2 gap-12 items-start">
        {/* Topic List */}
        <div className="space-y-8">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
            <h3 className="text-2xl font-black text-gray-900 mb-6 flex items-center gap-3">
              <BookOpen className="text-primary" /> נושאי לימוד נפוצים
            </h3>
            <div className="grid gap-3">
              {topics.summaries.length > 0 ? topics.summaries.map((topic, idx) => (
                <button 
                  key={idx}
                  onClick={() => handleSummaryClick(topic.title)}
                  className="w-full flex items-center justify-between p-5 bg-gray-50 hover:bg-white border border-gray-100 rounded-2xl transition-all text-right group hover:shadow-md"
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-white p-3 rounded-xl text-gray-400 group-hover:text-primary transition-colors shadow-sm">
                      <FileText size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-800">{topic.title}</h4>
                      <p className="text-xs text-gray-400">{topic.description}</p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-gray-300 group-hover:text-primary transition-transform group-hover:translate-x-[-4px]" />
                </button>
              )) : (
                <div className="py-10 text-center text-gray-400 font-medium">אין נושאים זמינים כרגע.</div>
              )}
            </div>
          </div>
        </div>

        {/* Custom Input */}
        <div className="space-y-8 sticky top-24">
          <div className="bg-gray-900 rounded-[3rem] p-10 md:p-12 text-white relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-40 h-40 bg-primary/20 rounded-full blur-3xl -mr-20 -mt-20"></div>
            <div className="relative z-10">
              <h3 className="text-3xl font-black mb-4 flex items-center gap-3">
                <Sparkles className="text-yellow-400" /> סיכום אישי (AI)
              </h3>
              <p className="text-gray-400 font-medium mb-8">
                לא מצאת את הנושא שחיפשת? כתוב אותו כאן והבינה המלאכותית תייצר עבורך סיכום ומבחן מותאמים אישית.
              </p>
              
              <div className="space-y-6">
                <div className="relative">
                  <input 
                    type="text" 
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder="הזן נושא לימוד..."
                    className="w-full p-6 bg-white/10 border-2 border-white/10 rounded-2xl outline-none focus:border-primary focus:bg-white/20 transition-all font-bold placeholder:text-gray-500"
                  />
                  <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-500" size={24} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => handleSummaryClick(customTopic)}
                    disabled={!customTopic.trim() || loadingContent}
                    className="flex-1 bg-primary hover:bg-blue-600 disabled:opacity-30 text-white py-4 rounded-2xl font-black shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    <FileText size={20} />
                    ייצר סיכום
                  </button>
                  <button 
                    onClick={() => onStartTest({ count: 10, mode: 'TEST', difficulty: 'MEDIUM', topic: customTopic })}
                    disabled={!customTopic.trim() || loadingContent}
                    className="flex-1 bg-white text-gray-900 hover:bg-gray-100 disabled:opacity-30 py-4 rounded-2xl font-black shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    <CheckSquare size={20} />
                    ייצר מבחן
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex items-start gap-4">
            <div className="bg-blue-50 p-3 rounded-2xl text-primary"><Info size={24} /></div>
            <div>
              <h4 className="font-bold text-gray-900 mb-1">טיפ ללמידה</h4>
              <p className="text-sm text-gray-500 leading-relaxed">
                לאחר קריאת הסיכום, מומלץ לבצע את מבחן התרגול. ה-AI מנתח את התשובות שלך ועוזר לך להבין איפה כדאי להשתפר.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResourcesView;
