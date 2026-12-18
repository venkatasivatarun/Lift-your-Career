import React, { useState } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { CAREER_SKILL_TEMPLATES } from '../data/catalog';
import { createSafeId, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { AppLanguage, SkillLevel, UserProfile } from '../types';

interface OnboardingWizardProps {
  profile: UserProfile;
  onComplete: (updated: UserProfile) => void;
}

const INTEREST_OPTIONS = [
  'Software Development',
  'Data Analytics',
  'AI & Machine Learning',
  'Cybersecurity',
  'UI/UX Design',
  'Cloud & DevOps',
  'Product & Business',
];

const CAREER_GOAL_PRESETS = [
  'Data Analyst',
  'Software Developer',
  'AI Engineer',
  'Cybersecurity Analyst',
  'UI/UX Designer',
];

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({ profile, onComplete }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [displayName, setDisplayName] = useState(profile.displayName || '');
  const [collegeName, setCollegeName] = useState(profile.collegeName || '');
  const [degree, setDegree] = useState(profile.degree || 'B.Tech');
  const [branch, setBranch] = useState(profile.branch || '');
  const [academicYear, setAcademicYear] = useState(profile.academicYear || '2nd Year');

  const [careerInterests, setCareerInterests] = useState<string[]>(
    profile.careerInterests?.length ? profile.careerInterests : ['Software Development']
  );
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(profile.skillLevel || 'beginner');
  const [careerGoal, setCareerGoal] = useState(profile.careerGoal || 'Data Analyst');

  const [preferredLanguage, setPreferredLanguage] = useState<AppLanguage>(
    profile.preferredLanguage || 'en'
  );
  const [dailyMinutes, setDailyMinutes] = useState<number>(profile.dailyMinutes || 60);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleInterest = (item: string) => {
    setCareerInterests((prev) =>
      prev.includes(item)
        ? prev.length > 1
          ? prev.filter((x) => x !== item)
          : prev
        : prev.length < 6
        ? [...prev, item]
        : prev
    );
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Please provide your name.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const batch = writeBatch(db);
      const userRef = doc(db, 'users', profile.uid);

      const updatedFields = {
        displayName: displayName.trim().slice(0, 100),
        collegeName: collegeName.trim().slice(0, 150),
        degree: degree.trim().slice(0, 100),
        branch: branch.trim().slice(0, 100),
        academicYear: academicYear.trim().slice(0, 40),
        careerInterests: careerInterests.slice(0, 10),
        skillLevel,
        preferredLanguage,
        dailyMinutes: Number(dailyMinutes),
        careerGoal: careerGoal.trim().slice(0, 120) || 'Data Analyst',
        onboardingCompleted: true,
        updatedAt: serverTimestamp(),
      };

      batch.update(userRef, updatedFields);

      // Initialize baseline skill benchmarks for the chosen goal
      const template =
        CAREER_SKILL_TEMPLATES[updatedFields.careerGoal] || CAREER_SKILL_TEMPLATES['Data Analyst'];
      const baselineSelf = skillLevel === 'advanced' ? 65 : skillLevel === 'intermediate' ? 40 : 20;

      template.forEach((item) => {
        const skillId = createSafeId('skill');
        const skillRef = doc(db, 'users', profile.uid, 'skills', skillId);
        batch.set(skillRef, {
          id: skillId,
          ownerId: profile.uid,
          skillName: item.skillName,
          careerTrack: updatedFields.careerGoal,
          selfReportedLevel: baselineSelf,
          verifiedLevel: 0,
          requiredLevel: item.requiredLevel,
          priority: item.priority,
          evidenceSource: 'self_reported',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();

      onComplete({
        ...profile,
        ...updatedFields,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFE] flex items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-xl p-8">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-mono text-[#7057E8] mb-1">Step {step} of 3</p>
            <h1 className="text-xl font-bold text-[#111827]">Set up your CareerLift workspace</h1>
          </div>
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`w-7 h-7 rounded-lg text-xs font-mono flex items-center justify-center ${
                  step === n
                    ? 'bg-[#111827] text-white'
                    : step > n
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {step > n ? <Check className="w-3.5 h-3.5" /> : n}
              </span>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleFinish}>
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Student Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#7057E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    College / University Name
                  </label>
                  <input
                    type="text"
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    placeholder="e.g., JNTU Hyderabad"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#7057E8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Degree</label>
                  <input
                    type="text"
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                    placeholder="B.Tech / B.Sc / BCA"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#7057E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Branch / Major</label>
                  <input
                    type="text"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder="CSE / ECE / Commerce"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#7057E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Academic Year
                  </label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#7057E8]"
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                    <option value="Final Year / Graduating">Final Year / Graduating</option>
                    <option value="Recent Graduate">Recent Graduate</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (!displayName.trim()) {
                      setError('Please enter your name to continue.');
                      return;
                    }
                    setError('');
                    setStep(2);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-slate-800"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Primary Career Goal
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {CAREER_GOAL_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCareerGoal(preset)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                        careerGoal === preset
                          ? 'bg-[#7057E8] text-white border-[#7057E8]'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={careerGoal}
                  onChange={(e) => setCareerGoal(e.target.value)}
                  placeholder="Or type a specific role..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#7057E8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Career Interests (choose up to 6)
                </label>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((item) => {
                    const selected = careerInterests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleInterest(item)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                          selected
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Current Skill Level
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(['beginner', 'intermediate', 'advanced'] as SkillLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSkillLevel(lvl)}
                      className={`py-2.5 px-3 text-xs font-medium rounded-lg border capitalize ${
                        skillLevel === lvl
                          ? 'bg-[#F5F3FF] border-[#7057E8] text-[#111827]'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-sm text-slate-600 hover:text-slate-900"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-slate-800"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Preferred Learning Language
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { code: 'en' as AppLanguage, label: 'English' },
                    { code: 'te' as AppLanguage, label: 'తెలుగు (Telugu)' },
                    { code: 'hi' as AppLanguage, label: 'हिन्दी (Hindi)' },
                  ].map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setPreferredLanguage(item.code)}
                      className={`py-2.5 px-3 text-xs font-medium rounded-lg border ${
                        preferredLanguage === item.code
                          ? 'bg-[#F5F3FF] border-[#7057E8] text-[#111827]'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Available Daily Learning Time:{' '}
                  <span className="font-mono font-semibold text-[#111827]">
                    {dailyMinutes} mins/day
                  </span>
                </label>
                <input
                  type="range"
                  min={20}
                  max={240}
                  step={15}
                  value={dailyMinutes}
                  onChange={(e) => setDailyMinutes(Number(e.target.value))}
                  className="w-full accent-[#7057E8]"
                />
                <div className="flex justify-between text-xs text-slate-400 font-mono mt-1">
                  <span>20m</span>
                  <span>60m</span>
                  <span>120m</span>
                  <span>180m</span>
                  <span>240m</span>
                </div>
              </div>

              <div className="pt-4 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 text-sm text-slate-600 hover:text-slate-900"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#7057E8] text-white text-sm font-semibold rounded-lg hover:bg-[#5f46d8] disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Complete Setup</span>
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
