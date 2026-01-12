
import React from 'react';
import { ArrowRight, Sparkles, Bot } from 'lucide-react';
import ChatBot from './ChatBot.tsx';
import { Subject, Grade, User } from '../types.ts';

interface TeacherChatViewProps {
  user: User;
  onBack: () => void;
}

const TeacherChatView: React.FC<TeacherChatViewProps> = ({ user, onBack }) => {
  return (
    <div className="fixed inset-0 z-[100] bg-gray-50 flex flex-col animate-fade-in text-right" dir="rtl">
      {/* Simple Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-xl text-gray-400 transition-all group"
            title="חזרה ללוח הבקרה"
          >
            <ArrowRight size={24} className="group-hover:translate-x-1 transition-transform" />
          </button>
          <div className="h-6 w-px bg-gray-200 mx-1" />
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-100">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="font-black text-lg text-gray-900 leading-none">עוזר הוראה AI</h2>
              <p className="text-[10px] font-bold text-gray-400 uppercase mt-1">צ'אט פדגוגי אישי</p>
            </div>
          </div>
        </div>
        <div className="bg-gray-100 px-4 py-1.5 rounded-full text-[10px] font-black text-gray-500 uppercase tracking-widest hidden md:block">
          מצב עבודה פעיל
        </div>
      </div>

      {/* Full Screen Chat Area */}
      <div className="flex-1 relative overflow-hidden flex flex-col items-center p-4 md:p-8">
        {/* Background Decoration */}
        <div className="absolute inset-0 z-0 opacity-[0.02] pointer-events-none overflow-hidden flex items-center justify-center">
          <Bot size={600} className="rotate-12" />
        </div>
        
        <div className="w-full max-w-5xl flex-1 flex flex-col z-10">
          <div className="flex-1 bg-white rounded-[2.5rem] shadow-2xl border border-gray-100 overflow-hidden flex flex-col">
            <ChatBot 
              subject={Subject.MATH} 
              grade={Grade.GRADE_10} 
              userName={user.name}
              isTeacher={true}
              fullHeight={true}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherChatView;
