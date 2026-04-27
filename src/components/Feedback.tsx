import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, getDocs, addDoc, where, updateDoc, doc } from 'firebase/firestore';
import { Participant, OperationType } from '../types';
import { handleFirestoreError } from '../utils/firestore';
import { Star, Send, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

export default function Feedback() {
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStatus = async () => {
      if (!auth.currentUser?.email) return;
      try {
        const pQuery = query(collection(db, 'participants'), where('email', '==', auth.currentUser.email));
        const snapshot = await getDocs(pQuery);
        if (!snapshot.empty) {
          const p = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Participant;
          setParticipant(p);
          setSubmitted(p.feedbackSubmitted);
        }
      } catch (e) {
        handleFirestoreError(e, OperationType.GET, 'participants');
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) return setError("Please provide a rating");
    if (!participant) return;

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'feedback'), {
        participantId: participant.id,
        eventId: participant.eventId,
        rating,
        comments,
        createdAt: new Date().toISOString()
      });

      await updateDoc(doc(db, 'participants', participant.id), {
        feedbackSubmitted: true
      });

      setSubmitted(true);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'feedback');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-12 text-center font-mono">RETRIEVING FEEDBACK CHANNEL...</div>;

  if (!participant) {
    return (
      <div className="max-w-md mx-auto">
        <div className="bento-card text-center bg-red-500/10 border-red-500/30 text-red-400">
          <AlertCircle className="w-12 h-12 mx-auto mb-4" />
          <h3 className="text-xl font-black uppercase mb-2">Access Denied</h3>
          <p className="text-xs uppercase tracking-widest font-bold opacity-70">No Registration Link Found</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="max-w-md mx-auto">
        <div className="bento-card text-center bg-emerald-500/10 border-emerald-500/30">
          <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-6">
            <Star className="w-8 h-8 fill-current" />
          </div>
          <h3 className="text-2xl font-black uppercase mb-4 text-emerald-400">Transmission Received</h3>
          <p className="text-sm text-slate-400 leading-relaxed">Identity confirmed. Your feedback has been logged into the event ledger. Certification status updated.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bento-card bg-slate-800/40 p-12">
        <h2 className="text-4xl font-black uppercase mb-8 leading-none tracking-tight">Share Your <br />Experience.</h2>
        <form onSubmit={handleSubmit} className="space-y-8">
          {error && <div className="p-4 bg-red-500/10 border border-red-500/30 text-red-400 text-[10px] font-bold uppercase rounded-xl">{error}</div>}
          
          <div className="space-y-4">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Pulse Rating</label>
            <div className="flex gap-4">
              {[1, 2, 3, 4, 5].map(v => (
                <button 
                  key={v}
                  type="button"
                  onClick={() => setRating(v)}
                  className={`w-12 h-12 flex items-center justify-center rounded-xl border-2 transition-all ${
                    rating >= v 
                    ? 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-600/30' 
                    : 'bg-slate-900 border-slate-700 text-slate-600 hover:border-slate-500'
                  }`}
                >
                  <Star className={`w-6 h-6 ${rating >= v ? 'fill-current' : ''}`} />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Coded Comments</label>
            <textarea 
              className="w-full bg-[#0F172A] border border-slate-700 rounded-2xl p-5 font-bold text-slate-200 min-h-[140px] focus:border-blue-500 outline-none transition-all placeholder:text-slate-700"
              placeholder="System diagnostics... What worked? What stalled?"
              value={comments}
              onChange={e => setComments(e.target.value)}
            />
          </div>

          <button 
            type="submit"
            disabled={submitting}
            className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black uppercase text-xl flex items-center justify-center gap-4 transition-all disabled:opacity-30 active:scale-[0.98] shadow-xl shadow-blue-600/20"
          >
            {submitting ? 'UPLOADING...' : 'SUBMIT PROTOCOL'}
            {!submitting && <Send className="w-5 h-5" />}
          </button>
        </form>
      </div>
    </div>
  );
}
