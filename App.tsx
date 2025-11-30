import React, { useState, useEffect } from 'react';
import { BoothExterior } from './components/BoothExterior';
import { BoothInterior } from './components/BoothInterior';
import { PhotoStrip } from './components/PhotoStrip';
import { AppState, PhotoSession } from './types';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.EXTERIOR);
  const [sessionData, setSessionData] = useState<PhotoSession | null>(null);

  const enterBooth = () => {
    setAppState(AppState.ENTERING);
    // Animation duration should match the CSS transition in BoothExterior
    setTimeout(() => {
      setAppState(AppState.INTERIOR);
    }, 2000);
  };

  const handlePhotoComplete = (session: PhotoSession) => {
    console.log("handlePhotoComplete called with session:", session);
    console.log("Session images count:", session.images?.length);
    setSessionData(session);
    setAppState(AppState.REVIEW);
    console.log("App state set to REVIEW");
  };

  const handleRetake = () => {
    setSessionData(null);
    setAppState(AppState.INTERIOR);
  };

  const exitBooth = () => {
    // Resetting to EXTERIOR effectively "leaves" the booth.
    // The BoothExterior component will render in its initial state (un-zoomed).
    setAppState(AppState.EXTERIOR);
    setSessionData(null);
  };

  // Debug logging
  useEffect(() => {
    console.log("App state changed:", appState);
    console.log("Session data:", sessionData ? `${sessionData.images?.length || 0} images` : 'null');
  }, [appState, sessionData]);

  return (
    <div className="w-full h-screen bg-black overflow-hidden relative">
      
      {/* Exterior Layer */}
      {(appState === AppState.EXTERIOR || appState === AppState.ENTERING) && (
        <div className="absolute inset-0 z-20">
          <BoothExterior 
            onEnter={enterBooth} 
            isEntering={appState === AppState.ENTERING} 
          />
        </div>
      )}

      {/* Interior Layer - Only show when NOT in REVIEW state */}
      {appState === AppState.INTERIOR && appState !== AppState.REVIEW && (
        <div className="absolute inset-0 z-10 animate-[fadeIn_1s_ease-in]">
          <BoothInterior 
            onComplete={handlePhotoComplete} 
            onExit={exitBooth}
          />
        </div>
      )}

      {/* Review Layer - Highest priority, always on top */}
      {appState === AppState.REVIEW && (
        <div className="absolute inset-0 z-50">
          {sessionData && sessionData.images && sessionData.images.length > 0 ? (
            <PhotoStrip session={sessionData} onRetake={handleRetake} />
          ) : (
            <div className="min-h-screen bg-neutral-900 flex items-center justify-center">
              <div className="text-white">
                {sessionData ? `Loading photos... (${sessionData.images?.length || 0} images)` : 'No session data'}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default App;