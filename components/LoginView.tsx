
import React, { useState } from 'react';
import { GraduationCap, User, ArrowRight, UserCircle, Presentation, BookOpen } from 'lucide-react';
import { User as UserType, UserRole } from '../types';

interface LoginViewProps {
  onLogin: (user: UserType) => void;
}

const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('STUDENT');

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const guestUser: UserType = {
      id: 'demo-' + Math.random().toString(36).substr(2, 9),
      name: name.trim(),
      provider: 'guest',
      photoUrl: '',
      role: role
    };
    onLogin(guestUser);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 via-white to-purple-50 font-sans">
      <div className="max-w-xl w-full bg-white rounded-[2.5rem] shadow-2xl p-8 md:p-12 border border-gray-100 relative overflow-hidden animate-fade-in text-center">
        
        <div className="absolute -top-12 -right-12 w-40 h-40 bg-blue-100 rounded-full opacity-50 blur-3xl"></div>
        <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-purple-100 rounded-full opacity-50 blur-3xl"></div>

        <div className="relative z-10">
          <div className="bg-primary w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 text-white shadow-lg rotate-3">
            < GraduationCap size={44} />
          </div>
          
          <h1 className="text-4xl font-black text-gray-900 mb-2">Lumdim AI</h1>
          <p className="text-xl text-gray-500 font-medium mb-10 transition-all duration-300">
            {role === 'TEACHER' ? 'עוזר ההוראה שלך בכל מקצוע, לכל כיתה.' : 'המורה הפרטי שלך בכל מקצוע, לכל כיתה.'}
          </p>

          <form onSubmit={handleStart} className="space-y-6">
            <div className="flex bg-gray-100 p-1 rounded-2xl mb-6">
              <button
                type="button"
                onClick={() => setRole('STUDENT')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all ${role === 'STUDENT' ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                <BookOpen size={18} />
                <span>אני תלמיד</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('TEACHER')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all ${role === 'TEACHER' ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                <Presentation size={18} />
                <span>אני מורה</span>
              </button>
            </div>

            <div className="relative">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="איך קוראים לך?"
                className="w-full p-5 pr-12 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 outline-none transition-all font-bold text-right text-lg"
                required
              />
              <User className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={24} />
            </div>

            <button
              type="submit"
              disabled={!name.trim()}
              className="w-full bg-gray-900 hover:bg-black text-white font-bold py-5 rounded-2xl transition-all flex items-center justify-center gap-3 text-xl shadow-xl hover:shadow-2xl hover:-translate-y-1 disabled:opacity-50"
            >
              <span>התחל עכשיו</span>
              <ArrowRight size={24} className="rotate-180" />
            </button>
            
            <p className="text-xs text-gray-400 mt-4 leading-relaxed">
              שימו לב: זוהי גרסת דמו. המערכת אינה מייצרת תכנים אמיתיים באמצעות AI בזמן אמת, אלא מדגימה סימולציה של חווית המשתמש בלבד.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginView;
