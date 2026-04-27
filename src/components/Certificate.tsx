import { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, getDocs, where, doc, updateDoc } from 'firebase/firestore';
import { Participant, Attendance, Event, OperationType, EventType } from '../types';
import { handleFirestoreError } from '../utils/firestore';
import { Award, Lock, Download, ExternalLink, QrCode } from 'lucide-react';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { jsPDF } from 'jspdf';
import { v4 as uuidv4 } from 'uuid';

export default function Certificate() {
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [attendance, setAttendance] = useState<Attendance | null>(null);
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!auth.currentUser?.email) return;
      try {
        const pQuery = query(collection(db, 'participants'), where('email', '==', auth.currentUser.email));
        const pSnap = await getDocs(pQuery);
        if (!pSnap.empty) {
          const p = { id: pSnap.docs[0].id, ...pSnap.docs[0].data() } as Participant;
          setParticipant(p);

          const eDoc = await getDocs(query(collection(db, 'events'), where('__name__', '==', p.eventId)));
          if (!eDoc.empty) {
            setEvent({ id: eDoc.docs[0].id, ...eDoc.docs[0].data() } as Event);
          }

          const aQuery = query(collection(db, 'attendance'), where('participantId', '==', p.id));
          const aSnap = await getDocs(aQuery);
          if (!aSnap.empty) {
            setAttendance({ id: aSnap.docs[0].id, ...aSnap.docs[0].data() } as Attendance);
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'multiple');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const hasAttendance = attendance && Object.values(attendance.stages).some(v => v === true);
  const isEligible = participant?.isVerified && participant?.feedbackSubmitted && hasAttendance;

  const generatePDF = async () => {
    if (!participant || !event) return;
    setGenerating(true);

    let hash = participant.certificateHash;
    if (!hash) {
      hash = uuidv4();
      await updateDoc(doc(db, 'participants', participant.id), { certificateHash: hash });
      setParticipant({ ...participant, certificateHash: hash });
    }

    const docPDF = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const verifyUrl = `${window.location.origin}/verify/${hash}`;

    // Title
    docPDF.setFontSize(40);
    docPDF.text("CERTIFICATE OF ACHIEVEMENT", 148, 60, { align: 'center' });
    
    // Subtitle
    docPDF.setFontSize(20);
    const certType = event.type === EventType.FEST ? "Participation Certificate" : "Interview Experience Letter";
    docPDF.text(certType, 148, 80, { align: 'center' });

    // Body
    docPDF.setFontSize(16);
    docPDF.text(`This is to certify that`, 148, 100, { align: 'center' });
    docPDF.setFontSize(24);
    docPDF.text(participant.name.toUpperCase(), 148, 115, { align: 'center' });
    
    docPDF.setFontSize(16);
    docPDF.text(`has successfully ${event.type === EventType.FEST ? 'participated in' : 'completed the interview stages of'}`, 148, 130, { align: 'center' });
    docPDF.setFontSize(20);
    docPDF.text(event.name, 148, 145, { align: 'center' });

    docPDF.setFontSize(12);
    docPDF.text(`Date: ${event.date}`, 148, 160, { align: 'center' });

    // Footer info
    docPDF.setFontSize(10);
    docPDF.text(`Certificate Hash: ${hash}`, 20, 190);
    docPDF.text(`Verify at: ${verifyUrl}`, 20, 195);

    docPDF.save(`Certificate_${participant.studentId}.pdf`);
    setGenerating(false);
  };

  if (loading) return <div className="p-12 text-center font-mono animate-pulse">GENERATING ELIGIBILITY MATRIX...</div>;

  if (!participant) return <div className="text-center p-12 uppercase font-bold opacity-40">NO RECORDS FOUND.</div>;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-8 space-y-6">
          <div className="bento-card bg-slate-800/40 p-10 h-full flex flex-col">
            <h2 className="text-4xl font-black uppercase mb-8 leading-none tracking-tight">
              Credential <br /> Vault.
            </h2>
            
            <div className="space-y-4 flex-grow">
              <div className="flex items-center justify-between p-5 rounded-2xl bg-slate-900/50 border border-slate-700/50">
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-500 tracking-widest mb-1">Payment Verification</p>
                  <p className="text-sm font-bold">Transaction Ledger Status</p>
                </div>
                {participant.isVerified ? <CheckIcon className="text-emerald-400 border-emerald-500/50" /> : <LockIcon className="text-red-400 border-red-500/50" />}
              </div>

              <div className="flex items-center justify-between p-5 rounded-2xl bg-slate-900/50 border border-slate-700/50">
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-500 tracking-widest mb-1">Stage Compliance</p>
                  <p className="text-sm font-bold">Minimum Attendance Verified</p>
                </div>
                {hasAttendance ? <CheckIcon className="text-emerald-400 border-emerald-500/50" /> : <LockIcon className="text-red-400 border-red-500/50" />}
              </div>

              <div className="flex items-center justify-between p-5 rounded-2xl bg-slate-900/50 border border-slate-700/50">
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-500 tracking-widest mb-1">Post-Event Audit</p>
                  <p className="text-sm font-bold">Feedback Protocol Received</p>
                </div>
                {participant.feedbackSubmitted ? <CheckIcon className="text-emerald-400 border-emerald-500/50" /> : <LockIcon className="text-red-400 border-red-500/50" />}
              </div>
            </div>

            {isEligible ? (
              <button 
                onClick={generatePDF}
                disabled={generating}
                className="w-full mt-10 py-5 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase text-xl rounded-2xl flex items-center justify-center gap-4 transition-all active:scale-[0.98] shadow-lg shadow-blue-600/20"
              >
                {generating ? 'GENERATING...' : 'Download Certificate'}
                {!generating && <Download />}
              </button>
            ) : (
              <div className="mt-10 p-5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-2xl text-[10px] font-bold uppercase text-center leading-relaxed tracking-widest">
                Gatekeeper Lock: Requirements Incomplete
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-4 space-y-6">
          <div className="bento-card h-1/2 flex flex-col items-center justify-center text-center bg-white/5 border-white/10 backdrop-blur-sm">
            <h4 className="text-[10px] font-bold uppercase text-slate-500 tracking-widest mb-6">Validation Hash</h4>
            {participant.certificateHash ? (
              <div className="bg-white p-3 rounded-2xl shadow-xl">
                <QRCodeSVG value={`${window.location.origin}/verify/${participant.certificateHash}`} size={160} />
              </div>
            ) : (
              <div className="w-40 h-40 rounded-2xl bg-slate-900/50 border border-slate-700 flex items-center justify-center text-[9px] uppercase font-bold text-slate-700 leading-tight p-8 italic">
                Awaiting Eligibility Clearance
              </div>
            )}
            <p className="text-[8px] text-slate-500 mt-6 max-w-[150px] leading-relaxed uppercase tracking-tighter">
              Verify instantly via CampusVault node network.
            </p>
          </div>
          
          <div className="bento-card h-[calc(50%-1.5rem)] bg-blue-600/10 border-blue-500/30 font-mono text-[9px] leading-relaxed text-blue-300">
            <p className="mb-2 opacity-50 uppercase tracking-widest">Internal Telemetry</p>
            <p className="border-b border-blue-500/20 pb-1 mb-1">Node: AP-SOUTH-1.STABLE</p>
            <p className="border-b border-blue-500/20 pb-1 mb-1">Kernel: EV-DRIVE-2.4</p>
            <p className="break-all">Hash: {participant.certificateHash || 'NOT_ASSIGNED'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <div className={`w-6 h-6 rounded-full bg-emerald-500/10 border flex items-center justify-center ${className}`}>
      <Award className="w-4 h-4" />
    </div>
  );
}

function LockIcon({ className }: { className?: string }) {
  return (
    <div className={`w-6 h-6 rounded-full bg-red-500/10 border flex items-center justify-center ${className}`}>
      <Lock className="w-3 h-3" />
    </div>
  );
}
