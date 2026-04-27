import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { 
  collection, 
  getDocs, 
  updateDoc, 
  doc, 
  setDoc, 
  query, 
  onSnapshot,
  writeBatch
} from 'firebase/firestore';
import { Event, Participant, Attendance, EventType } from '../types';
import { Check, X, RotateCcw, Activity, Users, Database } from 'lucide-react';

export default function AdminDashboard() {
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [attendance, setAttendance] = useState<Record<string, Attendance>>({});
  const [loading, setLoading] = useState(true);

  // Seed events if none exist
  const seedEvents = async () => {
    const batch = writeBatch(db);
    const demoEvents = [
      { id: 'f-2026', name: 'CAMPUS INNOVATION FEST', type: EventType.FEST, date: '2026-05-15', stages: ['Registration', 'Exhibition', 'Grand Finale'] },
      { id: 'd-2026', name: 'TECH-CORP PLACEMENT DRIVE', type: EventType.DRIVE, date: '2026-06-01', stages: ['Aptitude', 'Technical Round', 'HR Interview'] }
    ];
    
    for (const evt of demoEvents) {
      batch.set(doc(db, 'events', evt.id), { ...evt });
    }
    await batch.commit();
    window.location.reload();
  };

  useEffect(() => {
    const fetchEvents = async () => {
      const q = collection(db, 'events');
      const snapshot = await getDocs(q);
      const evts = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Event));
      setEvents(evts);
      if (evts.length > 0) setSelectedEventId(evts[0].id);
      setLoading(false);
    };
    fetchEvents();
  }, []);

  useEffect(() => {
    if (!selectedEventId) return;

    // Real-time listener for participants of selected event
    const pQuery = query(collection(db, 'participants')); // Simple join in app code for demo
    const unsubP = onSnapshot(pQuery, (snapshot) => {
      const ps = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() } as Participant))
        .filter(p => p.eventId === selectedEventId);
      setParticipants(ps);
    });

    const attQuery = query(collection(db, 'attendance'));
    const unsubA = onSnapshot(attQuery, (snapshot) => {
      const attMap: Record<string, Attendance> = {};
      snapshot.docs.forEach(d => {
        const data = d.data() as Attendance;
        attMap[data.participantId] = { id: d.id, ...data };
      });
      setAttendance(attMap);
    });

    return () => {
      unsubP();
      unsubA();
    };
  }, [selectedEventId]);

  const toggleVerification = async (pId: string, current: boolean) => {
    try {
      await updateDoc(doc(db, 'participants', pId), { isVerified: !current });
    } catch (e) {
      console.error(e);
    }
  };

  const toggleAttendance = async (pId: string, stageName: string) => {
    const currentAtt = attendance[pId];
    const newStages = { ...(currentAtt?.stages || {}) };
    newStages[stageName] = !newStages[stageName];

    try {
      if (currentAtt?.id) {
        await updateDoc(doc(db, 'attendance', currentAtt.id), { stages: newStages });
      } else {
        await setDoc(doc(collection(db, 'attendance')), {
          participantId: pId,
          eventId: selectedEventId,
          stages: newStages
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const selectedEvent = events.find(e => e.id === selectedEventId);

  if (loading) return <div className="text-center p-12 font-mono">INITIATING COMMAND CENTER...</div>;

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-slate-800 pb-8">
        <div>
          <div className="flex items-center gap-2 text-blue-500 mb-2">
            <Activity className="w-4 h-4 animate-pulse" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Live Engine Active</span>
          </div>
          <h2 className="text-4xl font-black uppercase tracking-tight">Admin Vault</h2>
        </div>
        
        <div className="flex gap-4">
          <select 
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 font-bold uppercase text-xs text-slate-200 outline-none focus:border-blue-500 transition-all"
          >
            {events.map(e => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
          {events.length === 0 && (
            <button 
              onClick={seedEvents}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center gap-2 font-bold uppercase text-xs transition-all shadow-lg shadow-blue-600/20"
            >
              <Database className="w-4 h-4" /> Seed System
            </button>
          )}
        </div>
      </header>

      {/* Stats - Bento Style */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bento-card flex flex-col justify-between h-32 bg-slate-800/30">
          <div className="flex justify-between items-start">
            <span className="text-[9px] font-bold uppercase text-slate-500 tracking-widest">Registrations</span>
            <Users className="w-4 h-4 text-blue-400" />
          </div>
          <span className="text-4xl font-extrabold text-slate-100">{participants.length}</span>
        </div>
        <div className="bento-card flex flex-col justify-between h-32 bg-slate-800/30">
          <div className="flex justify-between items-start">
            <span className="text-[9px] font-bold uppercase text-slate-500 tracking-widest">Verified Payments</span>
            <Check className="w-4 h-4 text-emerald-400" />
          </div>
          <span className="text-4xl font-extrabold text-emerald-400">{participants.filter(p => p.isVerified).length}</span>
        </div>
        <div className="bento-card flex flex-col justify-between h-32 bg-slate-800/30">
          <div className="flex justify-between items-start">
            <span className="text-[9px] font-bold uppercase text-slate-500 tracking-widest">Pending Verification</span>
            <RotateCcw className="w-4 h-4 text-orange-400 animate-spin-slow" />
          </div>
          <span className="text-4xl font-extrabold text-blue-400">{participants.filter(p => !p.isVerified).length}</span>
        </div>
      </div>

      {/* Attendance Grid - Bento Matrix Style */}
      <div className="bg-slate-800/40 border border-slate-700 rounded-3xl overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-700/50 bg-slate-900/40">
              <th className="p-5 font-mono text-[9px] uppercase text-slate-500 tracking-widest">Participant</th>
              <th className="p-5 font-mono text-[9px] uppercase text-slate-500 tracking-widest">Transaction</th>
              <th className="p-5 font-mono text-[9px] uppercase text-slate-500 tracking-widest text-center">Verify</th>
              {selectedEvent?.stages.map(stage => (
                <th key={stage} className="p-5 font-mono text-[9px] uppercase text-slate-500 tracking-widest text-center">{stage}</th>
              ))}
            </tr>
          </thead>
          <tbody className="text-sm">
            {participants.map(p => (
              <tr key={p.id} className="border-b border-slate-800/50 hover:bg-slate-700/30 transition-colors group">
                <td className="p-5">
                  <p className="font-bold text-slate-200">{p.name}</p>
                  <p className="text-[9px] text-slate-500 font-mono">{p.studentId}</p>
                </td>
                <td className="p-5">
                  <p className="text-[10px] font-mono text-slate-400 mb-1">{p.transactionId}</p>
                  <a href={p.receiptUrl} target="_blank" className="text-[9px] uppercase font-bold text-blue-400 hover:text-blue-300 transition-colors">Receipt</a>
                </td>
                <td className="p-5 text-center">
                  <button 
                    onClick={() => toggleVerification(p.id!, p.isVerified)}
                    className={`w-8 h-8 rounded-full border flex items-center justify-center mx-auto transition-all ${
                      p.isVerified 
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' 
                      : 'border-slate-700 text-slate-600 hover:border-slate-500'
                    }`}
                  >
                    {p.isVerified ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                  </button>
                </td>
                {selectedEvent?.stages.map(stage => {
                  const isPresent = attendance[p.id!]?.stages?.[stage] || false;
                  return (
                    <td key={stage} className="p-5 text-center">
                      <button 
                        onClick={() => toggleAttendance(p.id!, stage)}
                        className={`w-4 h-4 rounded-full border-2 mx-auto transition-all ${
                          isPresent 
                          ? 'bg-emerald-500 border-emerald-300 ring-4 ring-emerald-500/20' 
                          : 'bg-slate-700 border-slate-600 hover:border-slate-500'
                        }`}
                        title={isPresent ? 'Present' : 'Absent'}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {participants.length === 0 && (
          <div className="p-16 text-center text-slate-600 uppercase font-bold text-xs tracking-widest">
            STATION IDLE. NO TELEMETRY RECEIVED.
          </div>
        )}
      </div>
    </div>
  );
}
