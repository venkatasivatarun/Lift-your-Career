import React, { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Loader2, MailCheck } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { OnboardingWizard } from './components/OnboardingWizard';
import { PublicPortfolioView } from './components/PublicPortfolioView';
import { WorkspaceShell } from './components/WorkspaceShell';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import type { AppLanguage, UserProfile } from './types';

function getPortfolioSlugFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('portfolio');
  return slug && /^[a-z0-9-]+$/.test(slug) ? slug : null;
}

function CareerLiftRoot() {
  const [publicSlug, setPublicSlug] = useState<string | null>(() => getPortfolioSlugFromUrl());
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);
  const [landingLang, setLandingLang] = useState<AppLanguage>('en');
  const [verificationNotice, setVerificationNotice] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) {
        setProfile(null);
        return;
      }

      if (!user.emailVerified) {
        setProfile(null);
        return;
      }

      setLoadingProfile(true);
      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid: user.uid,
            email: user.email || `${user.uid}@student.local`,
            displayName: user.displayName || 'Student',
            preferredLanguage: landingLang,
            onboardingCompleted: false,
            role: 'student',
            status: 'active',
          };
          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile(newProfile);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      } finally {
        setLoadingProfile(false);
      }
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenPublicPreview = (slug: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('portfolio', slug);
    window.history.pushState({}, '', url.toString());
    setPublicSlug(slug);
  };

  const handleExitPublicPreview = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('portfolio');
    window.history.pushState({}, '', url.toString());
    setPublicSlug(null);
  };

  if (publicSlug) {
    return <PublicPortfolioView slug={publicSlug} onExit={handleExitPublicPreview} />;
  }

  if (!authReady || loadingProfile) {
    return (
      <div className="min-h-screen bg-[#FAFAFE] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-[#7057E8]" />
          <span>Loading CareerLift workspace...</span>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <>
        <LandingPage
          language={landingLang}
          onChangeLanguage={setLandingLang}
          onOpenAuth={(mode) => setAuthModalMode(mode)}
        />
        {authModalMode && (
          <AuthModal initialMode={authModalMode} onClose={() => setAuthModalMode(null)} />
        )}
      </>
    );
  }

  if (!firebaseUser.emailVerified) {
    return (
      <div className="min-h-screen bg-[#FAFAFE] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <MailCheck className="w-10 h-10 text-[#7057E8] mx-auto" />
          <h1 className="text-xl font-bold text-[#111827]">Verify your email to continue</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            We sent a verification link to <span className="font-semibold">{firebaseUser.email}</span>. Verify your address to protect your student workspace, then click Refresh Status.
          </p>
          {verificationNotice && (
            <p className="text-xs text-emerald-700 font-medium">{verificationNotice}</p>
          )}
          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={async () => {
                await firebaseUser.reload();
                if (auth.currentUser?.emailVerified) {
                  window.location.reload();
                } else {
                  setVerificationNotice('Email not verified yet — please check your inbox or spam folder.');
                }
              }}
              className="w-full py-2.5 bg-[#111827] text-white text-sm font-semibold rounded-lg"
            >
              I&apos;ve Verified — Refresh Status
            </button>
            <button
              type="button"
              onClick={async () => {
                await sendEmailVerification(firebaseUser);
                setVerificationNotice('Verification email resent!');
              }}
              className="w-full py-2.5 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="text-xs text-slate-500 hover:underline pt-1"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  if (profile.status === 'suspended') {
    return (
      <div className="min-h-screen bg-[#FAFAFE] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <h1 className="text-lg font-bold text-[#111827]">Account Suspended</h1>
          <p className="text-sm text-slate-600">
            Your CareerLift account has been suspended by an administrator.
          </p>
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="px-4 py-2 bg-[#111827] text-white text-sm font-medium rounded-lg"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (!profile.onboardingCompleted) {
    return <OnboardingWizard profile={profile} onComplete={setProfile} />;
  }

  return (
    <WorkspaceShell
      profile={profile}
      onProfileUpdated={setProfile}
      onOpenPublicPreview={handleOpenPublicPreview}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CareerLiftRoot />
    </ErrorBoundary>
  );
}
