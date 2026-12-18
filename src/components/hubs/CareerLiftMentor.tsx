import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { AlertCircle, Loader2, MessageSquare, Send } from 'lucide-react';
import { sendMentorMessage } from '../../lib/api';
import { createSafeId, db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { AppLanguage, MentorMessage, UserProfile } from '../../types';

interface CareerLiftMentorProps {
  profile: UserProfile;
  language: AppLanguage;
  messages: MentorMessage[];
}

const STARTER_PROMPTS = [
  'I have 2 hours daily and want to learn web development. Build me a realistic schedule.',
  'How should I explain a beginner project in an internship interview?',
  'Help me rewrite my project bullet points to sound results-oriented.',
  'I feel overwhelmed by too many YouTube playlists. How do I pick one and finish it?',
];

export const CareerLiftMentor: React.FC<CareerLiftMentorProps> = ({
  profile,
  language,
  messages,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || sending) return;

    setInput('');
    setError('');
    setSending(true);

    const userMsgId = createSafeId('msg');
    try {
      await setDoc(doc(db, 'users', profile.uid, 'mentorMessages', userMsgId), {
        id: userMsgId,
        ownerId: profile.uid,
        role: 'user',
        content: text.slice(0, 8000),
        createdAt: serverTimestamp(),
      });

      const res = await sendMentorMessage({
        message: text,
        history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        studentProfile: {
          displayName: profile.displayName,
          careerGoal: profile.careerGoal,
          skillLevel: profile.skillLevel,
          dailyMinutes: profile.dailyMinutes,
        },
        language,
      });

      const aiMsgId = createSafeId('msg');
      await setDoc(doc(db, 'users', profile.uid, 'mentorMessages', aiMsgId), {
        id: aiMsgId,
        ownerId: profile.uid,
        role: 'assistant',
        content: res.reply.slice(0, 8000),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{')) {
        handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/mentorMessages`);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to reach CareerLift Mentor.');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">CareerLift Mentor</h1>
        <p className="text-sm text-slate-600 mt-1">
          Practical, step-by-step guidance for study schedules, project ideas, resume phrasing, and interview preparation.
        </p>
      </div>

      {/* Starter Prompts */}
      <div className="flex flex-wrap gap-2">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => void handleSend(prompt)}
            className="text-left px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 hover:border-[#7057E8] transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Chat Container */}
      <div className="bg-white border border-slate-200 rounded-xl flex flex-col h-[540px]">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <MessageSquare className="w-8 h-8 text-[#7057E8] mb-3" />
              <p className="text-sm font-semibold text-[#111827]">
                Ask CareerLift Mentor anything practical
              </p>
              <p className="text-xs text-slate-500 max-w-md mt-1">
                Describe your daily available hours, current roadblock, or interview question for a concrete action plan.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#111827] text-white'
                      : 'bg-[#FAFAFE] border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="flex justify-start">
              <div className="bg-[#FAFAFE] border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-500 inline-flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7057E8]" />
                <span>Preparing practical plan...</span>
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="p-4 border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about study schedules, resume bullets, projects, or interviews..."
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#7057E8]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium bg-[#7057E8] text-white rounded-lg hover:bg-[#5f46d8] disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
