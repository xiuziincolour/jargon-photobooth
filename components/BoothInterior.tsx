import React, { useRef, useState, useEffect, useCallback } from 'react';
import { AppState, FILTERS, PhotoSession, PhotoStyle } from '../types';
import whiteLogo from '../img/whitelogo.png';

interface BoothInteriorProps {
  onComplete: (session: PhotoSession) => void;
  onExit: () => void;
}

export const BoothInterior: React.FC<BoothInteriorProps> = ({ onComplete, onExit }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  
  const [selectedStyle, setSelectedStyle] = useState<PhotoStyle>(PhotoStyle.NOIR);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [shotsTaken, setShotsTaken] = useState<string[]>([]);
  const [flashActive, setFlashActive] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Select a style to begin");

  // Initialize Camera
  useEffect(() => {
    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 1280, height: 720, facingMode: "user" } 
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
        setStatusMessage("Camera access denied. Please allow access.");
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const capturePhoto = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        // Set canvas to match video dimensions
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Mirror the image horizontally to feel like a mirror
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        
        // Draw unfiltered raw frame
        ctx.drawImage(video, 0, 0);
        
        ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset transform
        
        const dataUrl = canvas.toDataURL('image/png');
        return dataUrl;
      }
    }
    return null;
  }, []);

  const triggerFlash = () => {
    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 200);
  };

  const startSession = () => {
    if (isCountingDown) return;
    setIsCountingDown(true);
    setShotsTaken([]);
    runSequence(0);
  };

  const runSequence = (count: number) => {
    if (count >= 4) {
      // Finished
      setIsCountingDown(false);
      setStatusMessage("Developing...");
      setTimeout(() => {
        // Get latest shotsTaken using functional update
        setShotsTaken((currentShots) => {
          console.log("runSequence: currentShots.length =", currentShots.length);
          if (currentShots.length === 4) {
            const sessionData = {
              images: currentShots,
              style: selectedStyle,
              date: Date.now().toString()
            };
            console.log("runSequence: Calling onComplete with", sessionData);
            // Pass result to parent with latest photos
            onComplete(sessionData);
          } else {
            console.warn("runSequence: Expected 4 photos but got", currentShots.length);
          }
          return currentShots; // Don't modify state
        });
      }, 1500);
      return;
    }

    setStatusMessage(`Pose ${count + 1}/4`);
    
    // Countdown 3, 2, 1
    let timer = 3;
    setCountdown(timer);
    
    const interval = setInterval(() => {
      timer--;
      if (timer > 0) {
        setCountdown(timer);
      } else {
        clearInterval(interval);
        setCountdown(null);
        
        // Snap!
        triggerFlash();
        const photo = capturePhoto();
        
        if (photo) {
          setShotsTaken(prev => {
            const newShots = [...prev, photo];
            return newShots;
          });
        }

        // Wait a brief moment before next count or finish
        setTimeout(() => {
            runSequence(count + 1);
        }, 1500); // 1.5s pause between photo and next countdown start
      }
    }, 1000);
  };

  // Watch for completion - removed to prevent double calling onComplete
  // The runSequence function already handles completion
  // useEffect(() => {
  //   if (shotsTaken.length === 4 && isCountingDown) {
  //       setIsCountingDown(false);
  //       setTimeout(() => {
  //           onComplete({
  //               images: shotsTaken,
  //               style: selectedStyle,
  //               date: Date.now().toString()
  //           });
  //       }, 1000);
  //   }
  // }, [shotsTaken, isCountingDown, onComplete, selectedStyle]);


  return (
    <div className="relative w-full h-screen bg-neutral-900 flex items-center justify-center overflow-hidden">
      
      {/* White Logo at Top Center */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30">
        <img src={whiteLogo} alt="Logo" className="h-8 md:h-10 w-auto object-contain" />
      </div>
      
      {/* Booth Interior Texture/Lighting */}
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/dark-wood.png')] opacity-30 mix-blend-overlay pointer-events-none"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black/80 pointer-events-none"></div>

      {/* Main Machine Container */}
      <div className="relative z-10 w-full max-w-4xl bg-[#2a2a2a] p-4 rounded-xl border-8 border-[#3d2b1f] shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col md:flex-row overflow-hidden">
        
        {/* Screen/Mirror Area */}
        <div className="relative flex-1 bg-black rounded-lg overflow-hidden border-4 border-[#111] aspect-[4/3] shadow-inner">
            
          {/* Webcam Feed */}
          <video 
            ref={videoRef}
            autoPlay 
            playsInline
            muted
            className="w-full h-full object-cover transform -scale-x-100"
            style={{ filter: FILTERS[selectedStyle].css }}
          />

          {/* Flash Overlay */}
          {flashActive && <div className="absolute inset-0 bg-white animate-flash z-50" />}

          {/* UI Overlay on Screen */}
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
            {countdown !== null && (
              <div className="text-[12rem] font-bold text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.8)] animate-bounce font-mono">
                {countdown}
              </div>
            )}
            {!isCountingDown && shotsTaken.length === 0 && (
                <div className="absolute top-4 right-4 flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_red]"></div>
                    <span className="text-white/70 font-mono text-xs tracking-widest">REC</span>
                </div>
            )}
          </div>
          
          {/* Recent photos thumbs (optional visual feedback) */}
          <div className="absolute bottom-4 left-4 flex gap-2">
             {shotsTaken.map((shot, i) => (
                 <img key={i} src={shot} className="w-16 h-12 object-cover border border-white/50" style={{ filter: FILTERS[selectedStyle].css }} alt="thumb" />
             ))}
          </div>

          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Control Panel (Right Side) */}
        <div className="w-full md:w-64 bg-[#1a1a1a] p-6 flex flex-col gap-6 border-l-4 border-[#3d2b1f] relative">
          
          {/* Header / Exit */}
          <div className="flex justify-between items-end">
            <h2 className="text-neutral-600 text-[10px] font-mono uppercase tracking-[0.2em]">Booth 01</h2>
            <button 
              onClick={onExit}
              className="text-neutral-500 hover:text-red-400 text-[10px] font-bold font-mono uppercase tracking-widest border border-neutral-700 hover:border-red-900 px-2 py-1 rounded transition-colors"
            >
              Exit
            </button>
          </div>

          {/* Status Screen */}
          <div className="bg-[#0f380f] border-2 border-[#555] p-3 rounded shadow-[inset_0_0_10px_rgba(0,0,0,0.8)]">
             <p className="font-mono text-[#4ade80] text-xs uppercase text-center leading-relaxed tracking-wider shadow-[0_0_5px_rgba(74,222,128,0.3)]">
               {statusMessage}
             </p>
          </div>

          {/* Style Selectors */}
          <div className="flex flex-col gap-3">
             <label className="text-neutral-500 text-xs font-bold uppercase tracking-widest">Select Film</label>
             
             <button 
               onClick={() => setSelectedStyle(PhotoStyle.NOIR)}
               disabled={isCountingDown}
               className={`relative p-3 rounded border-2 text-left transition-all overflow-hidden group
                 ${selectedStyle === PhotoStyle.NOIR 
                   ? 'border-neutral-200 bg-neutral-800' 
                   : 'border-neutral-700 bg-neutral-900 opacity-60 hover:opacity-100'}
               `}
             >
                <div className="relative z-10">
                    <span className={`block font-serif font-bold ${selectedStyle === PhotoStyle.NOIR ? 'text-white' : 'text-neutral-400'}`}>
                        {FILTERS[PhotoStyle.NOIR].name}
                    </span>
                    <span className="text-[10px] text-neutral-500">Classic B&W</span>
                </div>
                {selectedStyle === PhotoStyle.NOIR && <div className="absolute right-2 top-3 w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_red]" />}
             </button>

             <button 
               onClick={() => setSelectedStyle(PhotoStyle.VIVID)}
               disabled={isCountingDown}
               className={`relative p-3 rounded border-2 text-left transition-all overflow-hidden group
                 ${selectedStyle === PhotoStyle.VIVID 
                   ? 'border-amber-400 bg-neutral-800' 
                   : 'border-neutral-700 bg-neutral-900 opacity-60 hover:opacity-100'}
               `}
             >
                <div className="relative z-10">
                    <span className={`block font-serif font-bold ${selectedStyle === PhotoStyle.VIVID ? 'text-amber-400' : 'text-neutral-400'}`}>
                        {FILTERS[PhotoStyle.VIVID].name}
                    </span>
                    <span className="text-[10px] text-neutral-500">Vibrant Color</span>
                </div>
                {selectedStyle === PhotoStyle.VIVID && <div className="absolute right-2 top-3 w-2 h-2 rounded-full bg-amber-500 shadow-[0_0_8px_orange]" />}
             </button>
          </div>

          <div className="flex-grow"></div>

          {/* Big Red Button */}
          <button
            onClick={startSession}
            disabled={isCountingDown}
            className={`
              w-full aspect-square rounded-full border-4 border-[#500] 
              flex items-center justify-center shadow-[0_5px_0_#300] active:shadow-none active:translate-y-[5px] active:border-[#300] transition-all
              ${isCountingDown ? 'bg-red-900 cursor-not-allowed' : 'bg-red-600 hover:bg-red-500 cursor-pointer'}
            `}
          >
            <span className="font-bold text-white/90 uppercase tracking-widest text-sm drop-shadow-md">
                {isCountingDown ? 'WAIT' : 'START'}
            </span>
          </button>
          
          {/* Coin slot visual */}
          <div className="absolute bottom-[-10px] right-6 w-8 h-12 bg-black border border-gray-600 rounded-sm">
             <div className="w-1 h-8 bg-gray-800 mx-auto mt-2"></div>
          </div>
        </div>

      </div>
    </div>
  );
};