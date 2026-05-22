import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Mic, Brain, CheckCircle, TrendingUp } from 'lucide-react';

const languages = [
  { code: 'hi', label: 'हिन्दी' },
  { code: 'mr', label: 'मराठी' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'en', label: 'English' }
];

const features = [
  { icon: <Mic size={20} className="text-primary" />, title: 'Voice in your language', desc: 'Speak and learn naturally' },
  { icon: <Brain size={20} className="text-primary" />, title: 'AI explanations', desc: 'Understand complex topics' },
  { icon: <CheckCircle size={20} className="text-primary" />, title: 'Smart quizzes', desc: 'Test your knowledge' },
  { icon: <TrendingUp size={20} className="text-primary" />, title: 'Progress tracking', desc: 'See your daily growth' }
];

export default function Landing() {
  const [selectedLang, setSelectedLang] = useState('hi');
  const { user, profile, signInWithGoogle, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && profile !== null) {
      if (profile?.onboarding_done) {
        navigate('/tutor');
      } else {
        navigate('/onboarding');
      }
    }
  }, [user, profile, navigate]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-[380px] bg-surface rounded-card border border-gray-200 p-8 flex flex-col items-center">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-primary rounded flex items-center justify-center">
            <BookOpen size={24} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-text">Vidya</h1>
        </div>
        
        {/* Tagline */}
        <p className="text-muted text-center mb-8">Your AI tutor in your language</p>

        {/* Language Selector */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => setSelectedLang(lang.code)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors border ${
                selectedLang === lang.code 
                  ? 'bg-primary text-white border-primary' 
                  : 'bg-white text-primary border-primary hover:bg-blue-50'
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>

        {/* Google Sign In */}
        <button
          onClick={signInWithGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-white border border-gray-300 rounded-btn text-text font-medium hover:bg-gray-50 transition-colors mb-8 disabled:opacity-50"
        >
          <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-5 h-5" />
          {loading ? 'Loading...' : 'Continue with Google'}
        </button>

        {/* Feature Grid */}
        <div className="grid grid-cols-2 gap-4 w-full">
          {features.map((feature, idx) => (
            <div key={idx} className="bg-white border border-gray-100 rounded-lg p-3 flex flex-col gap-1">
              <div className="mb-1">{feature.icon}</div>
              <h3 className="text-xs font-bold text-text">{feature.title}</h3>
              <p className="text-[10px] text-muted leading-tight">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
