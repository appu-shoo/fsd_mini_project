import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, getDocs, where } from 'firebase/firestore';
import { Participant, Event, OperationType } from '../types';
import { handleFirestoreError } from '../utils/firestore';
import { ShieldCheck, AlertTriangle, BookOpen, UserCheck, Calendar } from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  certificateHash: string;
}

export default function Verification({ certificateHash }: Props) {
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const lookup = async () => {
      try {
        const q = query(collection(db, 'participants'), where('certificateHash', '==', certificateHash));
        const snapshot = await getDocs(q);
        
        if (snapshot.empty) {
          setNotFound(true);
        } else {
          const p = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Participant;
          setParticipant(p);
          
          const eDoc = await getDocs(query(collection(db, 'events'), where('__name__', '==', p.eventId)));
          if (!eDoc.empty) {
            setEvent({ id: eDoc.docs[0].id, ...eDoc.docs[0].data() } as Event);
          }
        }
      } catch (e) {
        handleFirestoreError(e, OperationType.GET, 'participants/lookup');
      } finally {
        setLoading(false);
      }
    };
    lookup();
  }, [certificateHash]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#E4E3E0] flex items-center justify-center font-mono uppercase text-sm">
        Extricating Cryptographic Record...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#E4E3E0] p-6 lg:p-24 flex flex-col items-center">
      <div className="w-full max-w-2xl">
        <div className="flex items-center gap-3 mb-12 justify-center">
          <BookOpen className="w-10 h-10" />
          <h1 className="text-3xl font-black uppercase tracking-tighter">CampusVault Verify</h1>
        </div>

        {notFound ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border-4 border-red-600 p-12 text-center shadow-[16px_16px_0px_0px_rgba(220,38,38,1)]"
          >
            <AlertTriangle className="w-20 h-20 text-red-600 mx-auto mb-6" />
            <h2 className="text-4xl font-black uppercase text-red-600 mb-4">Verification Failure</h2>
            <p className="text-lg font-bold opacity-60">The specified certificate hash does not exist in our secure ledger.</p>
            <div className="mt-8 pt-8 border-t border-gray-100 font-mono text-[10px] break-all opacity-40">
              ENTRY: {certificateHash}
            </div>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border-4 border-[#141414] p-12 shadow-[16px_16px_0px_0px_rgba(20,20,20,1)]"
          >
            <div className="flex items-center gap-4 text-green-600 mb-8 pb-8 border-b-2 border-gray-100">
              <ShieldCheck className="w-16 h-16" />
              <div>
                <h2 className="text-4xl font-black uppercase leading-none">Record Validated</h2>
                <p className="font-mono text-[10px] uppercase opacity-60">Status: Authenticity Confirmed via CampusVault Ledger</p>
              </div>
            </div>

            <div className="space-y-8">
              <div className="flex items-start gap-4">
                <UserCheck className="w-6 h-6 mt-1 opacity-40" />
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">Recipient</label>
                  <p className="text-2xl font-black uppercase leading-tight">{participant?.name}</p>
                  <p className="text-sm font-bold opacity-60">{participant?.studentId}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <Calendar className="w-6 h-6 mt-1 opacity-40" />
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">Event Details</label>
                  <p className="text-2xl font-black uppercase leading-tight">{event?.name}</p>
                  <div className="flex items-center gap-4 mt-1">
                    <span className="text-sm font-bold px-2 py-0.5 border-2 border-[#141414]">{event?.type}</span>
                    <span className="text-sm font-mono opacity-60">{event?.date}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-12 bg-gray-50 border-2 border-[#141414] p-6 font-mono text-[10px] leading-relaxed break-all">
              <p className="font-bold border-b border-gray-200 pb-2 mb-2 uppercase">Ledger Integrity Manifest</p>
              <p>HASH: {certificateHash}</p>
              <p>NODE: AIS-PROD-SOUTH-1</p>
              <p>VERIFICATION_TIMESTAMP: {new Date().toISOString()}</p>
            </div>
            
            <a 
              href="/"
              className="mt-12 block text-center py-4 border-2 border-[#141414] font-black uppercase hover:bg-[#141414] hover:text-white transition-all"
            >
              Back to Home
            </a>
          </motion.div>
        )}

        <div className="mt-12 text-center">
            <p className="text-[10px] font-mono opacity-40 uppercase tracking-widest">
              Secured by CampusVault Protocol &copy; 2026<br />
              Digital Trust Engine v2.4.0
            </p>
        </div>
      </div>
    </div>
  );
}
