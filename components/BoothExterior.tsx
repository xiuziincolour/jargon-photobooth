import React, { useState } from 'react';
import whiteLogo from '../img/whitelogo.png';

interface BoothExteriorProps {
  onEnter: () => void;
  isEntering: boolean;
}

export const BoothExterior: React.FC<BoothExteriorProps> = ({ onEnter, isEntering }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [imgError, setImgError] = useState(false);

  // PLEASE REPLACE THIS URL WITH YOUR HOSTED IMAGE URL
  // The provided link appears to be broken/expired. 
  // If this fails to load, the app will display a CSS-styled fallback booth.
  const BOOTH_IMG = "https://file.302.ai/gpt/imgs/20250221/9c48b209d73d4d388658d34800293026.png";

  return (
    <div className={`relative w-full h-screen flex items-center justify-center overflow-hidden bg-neutral-900 transition-colors duration-1000 ${isEntering ? 'bg-black' : ''}`}>
      
      {/* White Logo at Top Center */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30">
        <img src={whiteLogo} alt="Logo" className="h-8 md:h-10 w-auto object-contain" />
      </div>
      
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-amber-900/20 via-black to-black opacity-50 pointer-events-none" />

      {/* Main Container */}
      <div 
        className={`relative transition-all duration-[2000ms] ease-in-out cursor-pointer group
          ${isEntering ? 'scale-[5] translate-y-20 opacity-0 pointer-events-none' : 'scale-100 hover:scale-[1.02]'}
        `}
        onClick={onEnter}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        
        {!imgError ? (
            <img 
            src={BOOTH_IMG} 
            alt="Vintage Photo Booth" 
            className="max-h-[85vh] w-auto object-contain drop-shadow-2xl z-10 relative"
            onError={() => setImgError(true)}
            />
        ) : (
            // CSS Fallback if image fails
            <div className="relative flex flex-col items-center drop-shadow-2xl z-10 select-none">
                {/* Lightbox Sign */}
                <div className="bg-[#fff9c4] border-4 border-black px-12 py-3 mb-[-5px] z-20 shadow-[0_0_30px_rgba(255,220,100,0.6)] animate-pulse">
                    <h1 className="font-['Playfair_Display'] font-black text-5xl tracking-[0.2em] text-black uppercase transform scale-y-90">PHOTOS</h1>
                </div>
                
                {/* Booth Box */}
                <div className="w-[360px] h-[500px] bg-[#4a3728] border-r-[16px] border-b-[16px] border-l-[10px] border-[#2e2219] relative overflow-hidden flex justify-center items-end shadow-2xl rounded-sm">
                    {/* Wood Texture */}
                     <div className="absolute inset-0 opacity-30 bg-[repeating-linear-gradient(90deg,transparent,transparent_2px,#000_2px,#000_4px)] mix-blend-overlay"></div>
                     <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-black/40"></div>
                    
                    {/* Doorway */}
                    <div className="w-[220px] h-[440px] bg-black relative shadow-[inset_0_0_40px_rgba(0,0,0,1)] overflow-hidden">
                        {/* Inner Light */}
                        <div className="absolute inset-0 bg-amber-600/10"></div>
                        
                        {/* Curtain (Left) */}
                        <div className="absolute left-0 top-0 bottom-0 w-16 bg-[#151515] rounded-br-[100px] origin-top-left shadow-[5px_0_15px_black] border-r border-white/5"></div>
                         {/* Curtain (Right) */}
                        <div className="absolute right-0 top-0 bottom-0 w-24 bg-[#151515] rounded-bl-[60px] origin-top-right transform translate-x-2 shadow-[-5px_0_15px_black] border-l border-white/5"></div>
                    </div>
                </div>
                
                {/* Base */}
                <div className="w-[380px] h-12 bg-[#1a1a1a] mt-[-2px] rounded-b-sm"></div>
            </div>
        )}

        {/* Hover Hint Overlay */}
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 transition-opacity duration-500 ${isHovered && !isEntering ? 'opacity-100' : 'opacity-0'}`}>
          <div className="bg-black/60 backdrop-blur-sm text-white px-6 py-3 rounded-full border border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.5)]">
            <span className="font-serif tracking-widest text-amber-100 animate-pulse">ENTER BOOTH</span>
          </div>
        </div>
      </div>

      {/* Instructional Text */}
      <div className={`absolute bottom-8 text-center transition-opacity duration-500 ${isEntering ? 'opacity-0' : 'opacity-100'}`}>
        <p className="text-amber-500/60 font-serif text-sm tracking-[0.2em] uppercase">Touch the booth to start</p>
        {imgError && <p className="text-red-500/30 text-[10px] mt-2 font-mono">Image load failed - using css fallback</p>}
      </div>
    </div>
  );
};