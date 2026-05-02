import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, doc, getDoc, updateDoc, increment, serverTimestamp, addDoc, limit, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { handleFirestoreError, OperationType } from '../lib/firestore-utils';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Plus, Camera as CameraIcon, History, LogOut, Users, Sparkles, Send, Clock } from 'lucide-react';
import { Camera } from './Camera';
import { formatDistanceToNow } from 'date-fns';

export const Home = () => {
  const { profile, logout } = useAuth();
  const [partnership, setPartnership] = useState<any>(null);
  const [partnerProfile, setPartnerProfile] = useState<any>(null);
  const [pendingKiss, setPendingKiss] = useState<any>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [celebration, setCelebration] = useState(false);

  useEffect(() => {
    if (!profile) return;

    // Listen for partnership
    const q = query(collection(db, 'partnerships'), where('userIds', 'array-contains', profile.uid));
    const unsubscribePartnership = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const pData = snapshot.docs[0].data();
        setPartnership({ id: snapshot.docs[0].id, ...pData });
        
        // Load partner profile
        const partnerId = pData.userIds.find((id: string) => id !== profile.uid);
        getDoc(doc(db, 'users', partnerId)).then(doc => {
          if (doc.exists()) setPartnerProfile(doc.data());
        });
      }
      setLoading(false);
    });

    // Listen for pending kisses
    const qKiss = query(
      collection(db, 'kisses'), 
      where('partnershipId', '!=', ''), // trigger index
      orderBy('partnershipId'),
      orderBy('sentAt', 'desc'),
      limit(1)
    );
    // Actually, simple query for just this partnership
    return () => unsubscribePartnership();
  }, [profile]);

  useEffect(() => {
    if (!partnership) return;
    
    const q = query(
      collection(db, 'kisses'), 
      where('partnershipId', '==', partnership.id),
      orderBy('sentAt', 'desc'),
      limit(20)
    );

    const unsubscribeKisses = onSnapshot(q, (snapshot) => {
      const kisses = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      const pending = kisses.find(k => k.status === 'pending');
      setPendingKiss(pending);
      setHistory(kisses.filter(k => k.status === 'completed'));
    });

    return () => unsubscribeKisses();
  }, [partnership]);

  const handleCapture = async (blob: Blob) => {
    if (!partnership || !profile) return;
    setIsSending(true);
    setShowCamera(false);

    try {
      const fileName = `kisses/${partnership.id}/${Date.now()}.jpg`;
      const storageRef = ref(storage, fileName);
      await uploadBytes(storageRef, blob);
      const url = await getDownloadURL(storageRef);

      if (pendingKiss && pendingKiss.receiverId === profile.uid) {
        // Completing a kiss
        const kissDocRef = doc(db, 'kisses', pendingKiss.id);
        await updateDoc(kissDocRef, {
          receiverPhotoUrl: url,
          status: 'completed',
          completedAt: serverTimestamp()
        });

        // Update partnership
        const partnershipRef = doc(db, 'partnerships', partnership.id);
        await updateDoc(partnershipRef, {
          kissCount: increment(1),
          lastKissAt: serverTimestamp()
        });
        
        setCelebration(true);
        setTimeout(() => setCelebration(false), 5000);
      } else {
        // Sending a new kiss
        const partnerId = partnership.userIds.find((id: string) => id !== profile.uid);
        await addDoc(collection(db, 'kisses'), {
          partnershipId: partnership.id,
          senderId: profile.uid,
          receiverId: partnerId,
          senderPhotoUrl: url,
          status: 'pending',
          sentAt: serverTimestamp()
        });
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'kisses');
    } finally {
      setIsSending(false);
    }
  };

  if (loading) return null;

  return (
    <div className="min-h-screen romantic-gradient font-sans flex flex-col items-center p-6 pb-24 overflow-x-hidden">
      <AnimatePresence>
        {celebration && (
          <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
            className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center"
          >
             <div className="relative">
                <motion.div 
                  animate={{ scale: [1, 1.2, 1], rotate: [0, 5, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 1 }}
                >
                  <Heart size={200} className="text-romantic-500 fill-romantic-500" />
                </motion.div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white font-display text-4xl font-bold whitespace-nowrap">
                   Kiss Synced!
                </div>
             </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full max-w-2xl">
        <header className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 rounded-2xl bg-white/50 backdrop-blur-sm border border-white/50 flex items-center justify-center">
                <Heart className="text-romantic-500 fill-romantic-500" size={24} />
             </div>
             <div>
                <h1 className="text-2xl font-display font-bold text-slate-800">KissSync</h1>
                <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Connected with {partnerProfile?.displayName || 'Partner'}</p>
             </div>
          </div>
          <button onClick={logout} className="p-3 bg-white/50 rounded-2xl border border-white/50 text-slate-400 hover:text-red-400 transition-colors">
            <LogOut size={20} />
          </button>
        </header>

        {/* Stats Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
           <motion.div 
             initial={{ x: -20, opacity: 0 }}
             animate={{ x: 0, opacity: 1 }}
             className="glass p-8 rounded-[2.5rem] flex flex-col items-center justify-center text-center shadow-xl"
           >
              <div className="text-5xl font-display font-bold text-romantic-500 mb-1">{partnership?.kissCount || 0}</div>
              <p className="text-xs uppercase tracking-widest text-slate-400 font-bold">Total Kisses</p>
              <div className="mt-4 flex gap-1">
                 {[...Array(5)].map((_, i) => (
                   <Heart key={i} size={12} className={i < (partnership?.streak || 0) % 5 ? "text-romantic-400 fill-romantic-400" : "text-slate-200 fill-slate-200"} />
                 ))}
              </div>
           </motion.div>

           <motion.div 
             initial={{ x: 20, opacity: 0 }}
             animate={{ x: 0, opacity: 1 }}
             transition={{ delay: 0.1 }}
             className="glass p-8 rounded-[2.5rem] flex flex-col items-center justify-center text-center shadow-xl"
           >
              <div className="text-3xl font-display font-bold text-lavender-500 mb-1">
                 {partnership?.lastKissAt ? formatDistanceToNow(partnership.lastKissAt.toDate()) : 'Never'}
              </div>
              <p className="text-xs uppercase tracking-widest text-slate-400 font-bold">Last Synchronized</p>
           </motion.div>
        </div>

        {/* Kiss Action Area */}
        <div className="mb-12">
          {pendingKiss ? (
            <div className="bg-white/90 rounded-[3rem] p-8 shadow-2xl border border-romantic-100 flex flex-col items-center text-center">
              {pendingKiss.senderId === profile.uid ? (
                <>
                  <div className="relative mb-6">
                    <img 
                      src={pendingKiss.senderPhotoUrl} 
                      className="w-48 h-48 rounded-full object-cover border-4 border-romantic-200 shadow-lg"
                      alt="Your kiss"
                    />
                    <div className="absolute -bottom-2 -right-2 bg-white p-3 rounded-full shadow-lg border border-romantic-100">
                      <Clock className="w-6 h-6 text-romantic-400 animate-pulse" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-display font-bold text-slate-800 mb-2">Kiss Sent!</h3>
                  <p className="text-slate-500 max-w-sm italic">Waiting for {partnerProfile?.displayName || 'your partner'} to receive and sync back... 💌</p>
                </>
              ) : (
                <>
                  <div className="relative mb-6">
                    <div className="w-48 h-48 rounded-full bg-romantic-100 flex items-center justify-center relative overflow-hidden">
                       <img 
                          src={pendingKiss.senderPhotoUrl} 
                          className="w-full h-full object-cover blur-xl opacity-60"
                          alt="Blurred kiss"
                       />
                       <Heart size={64} className="text-romantic-500 fill-romantic-500 absolute animate-bounce" />
                    </div>
                    <div className="absolute -bottom-2 -right-2 bg-romantic-500 p-3 rounded-full shadow-lg">
                      <Sparkles className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-display font-bold text-slate-800 mb-2">Incoming Kiss!</h3>
                  <p className="text-slate-500 mb-8 italic">{partnerProfile?.displayName || 'Your partner'} sent you a kiss. Response to sync! 💋</p>
                  <button 
                    onClick={() => setShowCamera(true)}
                    className="group bg-romantic-500 hover:bg-romantic-600 text-white font-bold px-12 py-5 rounded-full text-lg shadow-xl shadow-romantic-200 transition-all flex items-center gap-3 active:scale-95"
                  >
                    <CameraIcon size={24} />
                    <span>Sync Back</span>
                  </button>
                </>
              )}
            </div>
          ) : (
            <div 
              className="bg-white/40 rounded-[3rem] p-12 border-2 border-dashed border-romantic-200 flex flex-col items-center justify-center text-center group cursor-pointer hover:bg-white/60 transition-all"
              onClick={() => setShowCamera(true)}
            >
               <div className="w-24 h-24 bg-romantic-100 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Plus className="text-romantic-500" size={48} />
               </div>
               <h3 className="text-3xl font-display font-bold text-slate-800 mb-2">Send a Kiss</h3>
               <p className="text-slate-400 italic">Brighten their day with a fresh pucker! 💖</p>
            </div>
          )}
        </div>

        {/* Gallery/History */}
        <div className="space-y-6">
           <div className="flex items-center justify-between px-2">
              <h3 className="text-xl font-display font-bold text-slate-800 flex items-center gap-2">
                <History className="text-romantic-400" size={20} />
                Recent Synced Kisses
              </h3>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{history.length} Memories</span>
           </div>

           <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {history.map((kiss, idx) => (
                <motion.div 
                  key={kiss.id} 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.05 }}
                  className="aspect-square relative group overflow-hidden rounded-[2rem] shadow-lg border border-white"
                >
                  <div className="absolute inset-0 flex">
                     <img src={kiss.senderPhotoUrl} className="w-1/2 h-full object-cover grayscale-[0.3] group-hover:grayscale-0 transition-all" />
                     <img src={kiss.receiverPhotoUrl} className="w-1/2 h-full object-cover grayscale-[0.3] group-hover:grayscale-0 transition-all" />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                     <p className="text-[10px] text-white font-medium uppercase tracking-widest">
                       {kiss.completedAt ? formatDistanceToNow(kiss.completedAt.toDate()) : 'Recently'} ago
                     </p>
                  </div>
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                     <Heart size={20} className="text-white fill-romantic-500" />
                  </div>
                </motion.div>
              ))}
              {history.length === 0 && (
                <div className="col-span-full py-12 text-center text-slate-300 italic flex flex-col items-center">
                   <Sparkles size={40} className="mb-4 opacity-30" />
                   <p>No memories yet. Send your first kiss above!</p>
                </div>
              )}
           </div>
        </div>
      </div>

      <AnimatePresence>
        {showCamera && (
          <Camera 
            title={pendingKiss && pendingKiss.receiverId === profile.uid ? "Receive Their Kiss" : "Send A Kiss"}
            onClose={() => setShowCamera(false)}
            onCapture={handleCapture}
          />
        )}
      </AnimatePresence>

      {isSending && (
        <div className="fixed inset-0 z-[100] bg-white/60 backdrop-blur-sm flex items-center justify-center">
           <div className="bg-white p-10 rounded-[3rem] shadow-2xl flex flex-col items-center gap-6">
              <div className="w-16 h-16 border-4 border-romantic-200 border-t-romantic-500 rounded-full animate-spin"></div>
              <p className="text-xl font-display font-bold text-slate-800">Synchronizing Magic...</p>
           </div>
        </div>
      )}
    </div>
  );
};
