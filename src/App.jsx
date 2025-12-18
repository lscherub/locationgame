import React, { useEffect, useState, useRef } from 'react';
import { MapPin, Compass, RotateCcw, Menu, Settings, ChevronRight, X, Navigation, CheckCircle, Camera, Loader, Lock } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LocationProvider, useLocation } from './contexts/LocationContext';
import { useQuests } from './hooks/useQuests';
import QuestMap from './components/QuestMap';

// Styles
const styles = {
  container: {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: '#f8fafc', overflow: 'hidden'
  },
  mapLayer: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0
  },
  uiLayer: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10,
    pointerEvents: 'none',
  }
};

function LocationGame() {
  const { user, signInAnonymously, loading: authLoading, error: authError } = useAuth();
  const { location, loading: locLoading, error: locError, requestLocation } = useLocation();
  const [radiusInput, setRadiusInput] = useState(500);
  const [activeRadius, setActiveRadius] = useState(500);

  useEffect(() => {
    const timer = setTimeout(() => { setActiveRadius(radiusInput); }, 600);
    return () => clearTimeout(timer);
  }, [radiusInput]);

  const { quests, loading: questsLoading, activeQuest, joinQuest, completeQuest, uploading, refresh } = useQuests(user, location, activeRadius);
  const [panelOpen, setPanelOpen] = useState(true);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!user && !authLoading) signInAnonymously();
  }, [user, authLoading]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) completeQuest(e.target.files[0]);
  };

  return (
    <div style={styles.container}>
      <div style={styles.mapLayer}>
        <QuestMap
          location={location} quests={quests} searchRadius={activeRadius} onJoin={joinQuest}
        />
      </div>

      <div style={styles.uiLayer}>

        {/* Open Button (Visible when closed) */}
        {!panelOpen && (
          <div className="absolute bottom-6 right-6 pointer-events-auto md:top-6 md:right-6 md:bottom-auto">
            <button
              onClick={() => setPanelOpen(true)}
              className="bg-white text-slate-800 p-4 rounded-full shadow-xl hover:bg-emerald-50 hover:text-emerald-600 transition-all active:scale-95 border border-slate-200"
            >
              {activeQuest ? <MapPin className="w-6 h-6 text-emerald-600" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        )}

        {/* Side Panel */}
        <div
          className={`
                    pointer-events-auto absolute bg-white/95 backdrop-blur-md shadow-2xl flex flex-col border-l border-slate-200
                    transition-transform duration-300 ease-in-out
                    
                    /* Desktop: Right Side, Full Height, 400px Wide */
                    md:top-0 md:right-0 md:bottom-0 md:w-[400px] md:h-full md:rounded-l-3xl md:rounded-tr-none md:left-auto
                    
                    /* Mobile: Bottom Sheet, 70% Height, Full Width */
                    top-auto left-0 right-0 bottom-0 h-[70vh] w-full rounded-t-3xl
                    
                    /* Transform based on state */
                    ${panelOpen ? 'translate-x-0 translate-y-0' : 'translate-y-full md:translate-y-0 md:translate-x-full'}
                `}
        >
          <div className="flex-none p-5 border-b border-slate-100 bg-white/50 relative">
            <div className="flex items-center justify-between mb-4">
              <h1 className="font-bold text-2xl text-slate-900 tracking-tight">
                {activeQuest ? 'Active Quest' : 'Explorer'}
              </h1>
              <div className="flex items-center gap-3">
                {!activeQuest && (
                  <button onClick={refresh} className={`p-2 bg-slate-100 rounded-full hover:bg-blue-50 text-slate-500 hover:text-blue-600 ${questsLoading ? 'animate-spin' : ''}`}>
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button onClick={() => setPanelOpen(false)} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
            </div>
            {!activeQuest && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <span>Scanning Range</span>
                  <span className="text-emerald-600">{radiusInput >= 1000 ? (radiusInput / 1000).toFixed(1) + ' km' : radiusInput + ' m'}</span>
                </div>
                <input type="range" min="200" max="5000" step="100" value={radiusInput} onChange={(e) => setRadiusInput(Number(e.target.value))} className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600" />
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-0 scroll-smooth">
            <div className="divide-y divide-slate-50">
              {activeQuest ? (
                <div className="p-6">
                  <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100 mb-6 flex flex-col items-center text-center">
                    <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center mb-4">
                      <MapPin className="w-8 h-8 text-amber-600" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800 mb-2">{activeQuest.location_type}</h2>
                    <p className="text-slate-600 mb-6">{activeQuest.description}</p>

                    {activeQuest.status === 'completed' ? (
                      <div className="w-full bg-emerald-100 text-emerald-700 p-4 rounded-xl flex items-center justify-center gap-2 font-bold"><CheckCircle className="w-5 h-5" /> Completed!</div>
                    ) : (
                      <div className="space-y-3 w-full">
                        <a href={`https://www.google.com/maps/dir/?api=1&destination=${activeQuest.lat},${activeQuest.lng}`} target="_blank" rel="noreferrer" className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-xl font-bold active:scale-95 transition-transform shadow-lg shadow-blue-200">
                          <Navigation className="w-4 h-4" /> Get Directions
                        </a>

                        {/* GEOFENCE CHECK: Only show if distance <= 10m */}
                        {activeQuest.distance <= 10 ? (
                          <>
                            <button onClick={() => fileInputRef.current?.click()} disabled={uploading} className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white py-3 rounded-xl font-bold active:scale-95 transition-transform disabled:opacity-50 shadow-lg shadow-emerald-200">
                              {uploading ? <Loader className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                              {uploading ? 'Uploading...' : 'Take Photo Proof'}
                            </button>
                            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" capture="environment" onChange={handleFileChange} />
                          </>
                        ) : (
                          <div className="w-full bg-slate-200 text-slate-500 py-3 rounded-xl font-bold flex items-center justify-center gap-2 cursor-not-allowed">
                            <Lock className="w-4 h-4" />
                            Get 10m Closer to Unlock ({Math.round(activeQuest.distance)}m)
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  {activeQuest.photo_url && (
                    <div className="mt-4 animate-fade-in">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 text-center">Your Submission</p>
                      <img src={activeQuest.photo_url} alt="Proof" className="w-full h-48 object-cover rounded-xl shadow-md border-2 border-white" />
                    </div>
                  )}
                </div>
              ) : (
                quests.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center p-6 opacity-60">
                    <Compass className="w-12 h-12 text-slate-300 mb-3" />
                    <p className="text-slate-500 font-medium">No results</p>
                  </div>
                ) : (
                  quests.map(quest => (<QuestCard key={quest.id} quest={quest} onJoin={() => joinQuest(quest.id)} />))
                )
              )}
              <div className="h-6"></div>
            </div>
          </div>
          <div className="flex-none p-5 border-t border-slate-100 bg-white/50 backdrop-blur-sm"><div className="flex items-center justify-between"><span className="font-bold text-slate-700 text-sm flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>Live</span></div></div>
        </div>
      </div>
    </div>
  );
}

function QuestCard({ quest, onJoin }) {
  return (
    <div className="group relative bg-white hover:bg-slate-50 transition-colors p-4 flex items-center gap-4 cursor-pointer active:scale-[0.99]">
      <div className="w-[60px] h-[60px] rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform group-hover:border-emerald-200"><MapPin className="w-6 h-6 text-emerald-600" /></div>
      <div className="flex-1 min-w-0 flex flex-col justify-center gap-1"><h3 className="font-bold text-slate-800 text-base leading-tight truncate">{quest.location_type}</h3><p className="text-sm text-slate-500 truncate font-medium">{quest.description}</p><button onClick={(e) => { e.stopPropagation(); onJoin(); }} className="mt-1 w-fit text-xs font-bold bg-slate-900 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-600 transition-colors shadow-sm">Start Quest</button></div>
      <div className="shrink-0 flex flex-col items-end gap-1"><span className="bg-slate-100 text-slate-600 text-xs font-bold px-2 py-1 rounded-full border border-slate-200">{Math.round(quest.distance)}m</span></div>
    </div>
  );
}
function LoadingScreen() { return <div className="fixed inset-0 flex items-center justify-center bg-slate-50 z-50">Loading...</div>; }
function ErrorScreen({ error, onRetry }) { return <div className="fixed inset-0 flex items-center justify-center bg-red-50 p-6 z-50"><button onClick={onRetry}>Retry</button></div>; }

export default function App() { return <AuthProvider><LocationProvider><LocationGame /></LocationProvider></AuthProvider>; }
