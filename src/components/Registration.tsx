import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, getDocs, addDoc, where, serverTimestamp } from 'firebase/firestore';
import { Event, EventType, Participant, OperationType } from '../types';
import { handleFirestoreError } from '../utils/firestore';
import { Check, Upload, ArrowRight, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

export default function Registration() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState<Participant | null>(null);
  const [formData, setFormData] = useState({
    studentId: '',
    name: auth.currentUser?.displayName || '',
    email: auth.currentUser?.email || '',
    eventId: '',
    transactionId: '',
    receiptUrl: 'https://via.placeholder.com/150?text=Receipt+Sample', // Simulation
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'events'));
        const evts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Event));
        setEvents(evts);
        
        // Check if user is already registered for any event
        if (auth.currentUser?.email) {
          const pQuery = query(collection(db, 'participants'), where('email', '==', auth.currentUser.email));
          const pSnapshot = await getDocs(pQuery);
          if (!pSnapshot.empty) {
            setRegistered({ id: pSnapshot.docs[0].id, ...pSnapshot.docs[0].data() } as Participant);
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'events');
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.eventId) return setError("Please select an event");
    
    setSubmitting(true);
    setError(null);
    try {
      // Check for duplicate student ID or Transaction ID
      const dupQuery = query(collection(db, 'participants'), where('transactionId', '==', formData.transactionId));
      const dupSnapshot = await getDocs(dupQuery);
      if (!dupSnapshot.empty) {
        throw new Error("Transaction ID already exists in our records.");
      }

      const docRef = await addDoc(collection(db, 'participants'), {
        ...formData,
        isVerified: false,
        feedbackSubmitted: false,
        createdAt: serverTimestamp(),
      });

      const newParticipant = { id: docRef.id, ...formData, isVerified: false, feedbackSubmitted: false, createdAt: new Date().toISOString() } as Participant;
      setRegistered(newParticipant);
    } catch (err: any) {
      setError(err.message || "Failed to register");
      handleFirestoreError(err, OperationType.WRITE, 'participants');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-12 text-center font-mono animate-pulse">Scanning events grid...</div>;

  if (registered) {
    return (
      <div className="max-w-2xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bento-card border-emerald-500/30"
        >
          <div className="flex items-center gap-4 text-emerald-400 mb-8 border-b border-slate-700 pb-6">
            <div className="bg-emerald-500/20 p-3 rounded-full">
               <Check className="w-8 h-8 stroke-[3px]" />
            </div>
            <div>
              <h2 className="text-3xl font-black uppercase tracking-tight">Access Initialized</h2>
              <p className="text-[10px] font-mono opacity-50 uppercase">Registration ID: {registered.id?.slice(0, 8)}</p>
            </div>
          </div>
          <div className="space-y-4 mb-8">
            <div className="flex justify-between items-center bg-slate-900/50 p-4 rounded-xl border border-slate-700/50">
              <span className="font-mono text-[10px] uppercase opacity-50 tracking-widest">Operator</span>
              <span className="font-bold text-slate-200">{registered.name}</span>
            </div>
            <div className="flex justify-between items-center bg-slate-900/50 p-4 rounded-xl border border-slate-700/50">
              <span className="font-mono text-[10px] uppercase opacity-50 tracking-widest">Protocol</span>
              <span className="font-bold text-slate-200">{events.find(e => e.id === registered.eventId)?.name || 'Unknown'}</span>
            </div>
            <div className="flex justify-between items-center bg-slate-900/50 p-4 rounded-xl border border-slate-700/50">
              <span className="font-mono text-[10px] uppercase opacity-50 tracking-widest">Vault Status</span>
              <span className={`font-bold uppercase text-sm ${registered.isVerified ? 'text-emerald-400' : 'text-blue-500 animate-pulse'}`}>
                {registered.isVerified ? 'Verified' : 'Verification In Progress'}
              </span>
            </div>
          </div>
          <div className="bg-blue-600/10 border border-blue-500/20 p-4 rounded-xl">
            <p className="text-[11px] text-blue-300 leading-relaxed italic text-center">
              Target telemetry is being synchronized with the global vault. Stage eligibility will unlock upon administrative clearance.
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 space-y-6">
        <div className="bento-card bg-blue-600/10 border-blue-500/20">
          <h2 className="text-3xl font-black uppercase tracking-tighter mb-4 leading-tight text-blue-400">
            SECURE YOUR <br /> SPOT.
          </h2>
          <p className="text-sm text-slate-400">
            Provide identity credentials and transaction reference to initialize registration.
          </p>
        </div>
        
        <div className="space-y-3">
          {events.length === 0 && (
             <div className="p-4 bg-orange-500/10 border border-orange-500/30 text-orange-400 rounded-xl font-bold text-xs uppercase tracking-widest text-center">
               NO ACTIVE MISSION PROTOCOLS.
             </div>
          )}
          {events.map(event => (
            <button 
              key={event.id}
              onClick={() => setFormData({ ...formData, eventId: event.id })}
              className={`w-full text-left p-5 rounded-2xl border transition-all group ${
                formData.eventId === event.id 
                ? 'bg-blue-600 border-blue-500 shadow-lg shadow-blue-600/20' 
                : 'bg-slate-800/40 border-slate-700 hover:border-slate-500'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                  formData.eventId === event.id ? 'bg-white/20 text-white' : 'bg-slate-700 text-slate-400'
                }`}>
                  {event.type}
                </span>
                <span className={`font-mono text-[9px] ${formData.eventId === event.id ? 'text-blue-100' : 'text-slate-500'}`}>{event.date}</span>
              </div>
              <h4 className={`text-lg font-bold uppercase transition-transform ${formData.eventId === event.id ? 'text-white' : 'text-slate-200'}`}>
                {event.name}
              </h4>
              <div className="flex flex-wrap gap-2 mt-3">
                {event.stages.map(s => (
                  <span key={s} className={`text-[8px] uppercase tracking-widest ${formData.eventId === event.id ? 'text-white/60' : 'text-slate-600'}`}>{s}</span>
                ))}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-8">
        <form onSubmit={handleSubmit} className="bg-slate-800/40 border border-slate-700 p-8 rounded-3xl space-y-6">
          {error && (
            <div className="p-4 bg-red-600/10 border border-red-500/30 text-red-400 rounded-xl flex gap-3 text-sm font-bold items-center">
              <AlertCircle className="w-5 h-5" /> {error}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Student Identity</label>
              <input 
                required
                className="w-full bg-[#0F172A] border border-slate-700 rounded-xl p-4 font-bold text-slate-200 focus:border-blue-500 outline-none transition-all"
                placeholder="Full Name"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Campus ID</label>
              <input 
                required
                className="w-full bg-[#0F172A] border border-slate-700 rounded-xl p-4 font-bold text-slate-200 focus:border-blue-500 outline-none transition-all"
                value={formData.studentId}
                placeholder="Ex: CS-2026-001"
                onChange={e => setFormData({ ...formData, studentId: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Transaction ID</label>
            <input 
              required
              className="w-full bg-[#0F172A] border border-slate-700 rounded-xl p-4 font-bold text-slate-200 focus:border-blue-500 outline-none transition-all"
              value={formData.transactionId}
              placeholder="UTR or Reference Number"
              onChange={e => setFormData({ ...formData, transactionId: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Payment Evidence</label>
            <div className="border border-dashed border-slate-700 rounded-2xl p-8 text-center bg-slate-900/50 hover:bg-slate-800 transition-all cursor-pointer relative overflow-hidden group">
              <Upload className="mx-auto w-10 h-10 text-slate-600 group-hover:text-blue-500 mb-3 transition-colors" />
              <p className="text-xs font-bold uppercase text-slate-500 group-hover:text-slate-300">Drag/Drop Secure Receipt</p>
              <p className="text-[10px] text-slate-600 mt-1 uppercase">PDF, JPG, PNG allowed</p>
              <input 
                type="file" 
                className="absolute inset-0 opacity-0 cursor-pointer" 
                accept=".pdf,.jpg,.png"
                onChange={() => alert("Simulation: File encrypted and uploaded.")}
              />
            </div>
          </div>
          <button 
            type="submit"
            disabled={submitting || !formData.eventId}
            className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black uppercase text-lg flex items-center justify-center gap-4 transition-all disabled:opacity-30 active:scale-[0.98] shadow-lg shadow-blue-600/20"
          >
            {submitting ? 'PROCESSING...' : 'INITIALIZE REGISTRATION'}
            {!submitting && <ArrowRight />}
          </button>
        </form>
      </div>
    </div>
  );
}
