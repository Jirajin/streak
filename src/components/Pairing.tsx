import React, { useState } from 'react';
import { collection, query, where, getDocs, updateDoc, doc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { handleFirestoreError, OperationType } from '../lib/firestore-utils';
import { motion } from 'motion/react';
import { Heart, UserPlus, LogOut, Copy, Check } from 'lucide-react';

export const Pairing = () => {
  const { profile, logout } = useAuth();
  const [partnerCode, setPartnerCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const copyCode = () => {
    navigator.clipboard.writeText(profile?.inviteCode || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handePair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !partnerCode) return;
    setLoading(true);
    setError(null);

    try {
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('inviteCode', '==', partnerCode.toUpperCase()));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        setError('Invalid invite code. Please check and try again.');
        setLoading(false);
        return;
      }

      const partnerDoc = querySnapshot.docs[0];
      const partnerData = partnerDoc.data();

      if (partnerDoc.id === profile.uid) {
        setError("You can't pair with yourself, silly! ❤️");
        setLoading(false);
        return;
      }

      if (partnerData.partnerId) {
        setError('This person already has a partner!');
        setLoading(false);
        return;
      }

      // Create partnership
      const partnershipRef = await addDoc(collection(db, 'partnerships'), {
        userIds: [profile.uid, partnerDoc.id],
        kissCount: 0,
        streak: 0,
        createdAt: serverTimestamp(),
        lastKissAt: null
      });

      // Update both users
      await updateDoc(doc(db, 'users', profile.uid), { partnerId: partnerDoc.id });
      await updateDoc(doc(db, 'users', partnerDoc.id), { partnerId: profile.uid });

    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'pairing');
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 romantic-gradient font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white/80 backdrop-blur-xl p-8 rounded-[2rem] shadow-xl border border-white/50 text-center"
      >
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-romantic-100 rounded-full">
            <Heart className="w-8 h-8 text-romantic-500 fill-romantic-500" />
          </div>
        </div>

        <h1 className="text-3xl font-display font-bold text-slate-800 mb-2">Connect Your Love</h1>
        <p className="text-slate-500 mb-8 italic">Pair with your partner to start sending kisses 💋</p>

        <div className="space-y-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-3">Your Invitation Code</p>
            <div className="flex items-center justify-between bg-white border border-romantic-200 rounded-2xl p-4 shadow-inner">
              <span className="text-2xl font-mono font-bold tracking-tighter text-romantic-600">{profile?.inviteCode}</span>
              <button 
                onClick={copyCode}
                className="p-2 hover:bg-romantic-50 rounded-xl transition-colors text-romantic-500"
              >
                {copied ? <Check size={20} /> : <Copy size={20} />}
              </button>
            </div>
            <p className="text-xs text-slate-400 mt-2">Send this code to your partner</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="h-[1px] flex-1 bg-slate-200"></div>
            <span className="text-xs font-bold text-slate-300 uppercase letter-spacing-widest">or</span>
            <div className="h-[1px] flex-1 bg-slate-200"></div>
          </div>

          <form onSubmit={handePair} className="space-y-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-3 text-left pl-1">Partner's Code</p>
              <input
                type="text"
                placeholder="Enter 6-digit code"
                value={partnerCode}
                onChange={(e) => setPartnerCode(e.target.value.toUpperCase())}
                className="w-full bg-white border border-slate-200 focus:border-romantic-400 focus:ring-4 focus:ring-romantic-100 outline-none rounded-2xl p-4 text-center text-xl font-mono uppercase transition-all"
                maxLength={6}
              />
            </div>
            {error && <p className="text-sm text-red-500 bg-red-50 p-3 rounded-xl">{error}</p>}
            <button
              type="submit"
              disabled={loading || partnerCode.length !== 6}
              className="w-full bg-romantic-500 hover:bg-romantic-600 disabled:opacity-50 text-white font-bold py-4 rounded-2xl shadow-lg shadow-romantic-200 transition-all flex items-center justify-center gap-2 group"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <UserPlus size={20} />
                  <span>Connect Hearts</span>
                </>
              )}
            </button>
          </form>
        </div>

        <button 
          onClick={logout}
          className="mt-12 flex items-center justify-center gap-2 text-slate-400 hover:text-slate-600 transition-colors mx-auto text-sm"
        >
          <LogOut size={16} />
          <span>Sign out and try later</span>
        </button>
      </motion.div>
    </div>
  );
};
