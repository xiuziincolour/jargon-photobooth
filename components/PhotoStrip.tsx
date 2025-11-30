import React, { useRef, useEffect, useState } from 'react';
import { PhotoSession, FILTERS } from '../types';
import logoImg from '../img/logo.png';
import footerImg from '../img/hodlinghands.png';
import whiteLogo from '../img/whitelogo.png';
// Temporarily disable QR code to test if it's causing issues
// import { QRCodeSVG } from 'qrcode.react';

interface PhotoStripProps {
  session: PhotoSession;
  onRetake: () => void;
}

export const PhotoStrip: React.FC<PhotoStripProps> = ({ session, onRetake }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string>('');
  // Persist session data to prevent loss
  const sessionRef = useRef<PhotoSession | null>(null);
  
  // Initialize sessionRef immediately on first render
  if (!sessionRef.current && session && session.images && session.images.length > 0) {
    sessionRef.current = { ...session };
    console.log("PhotoStrip: Initialized sessionRef with", sessionRef.current.images.length, "photos");
  }
  
  // Update ref when session changes, but keep previous data if new session is invalid
  // This ensures photos persist even if session prop becomes empty
  useEffect(() => {
    console.log("PhotoStrip: useEffect triggered, session:", session);
    if (session && session.images && session.images.length > 0) {
      // Only update if we have valid images
      sessionRef.current = { ...session }; // Create a copy to prevent reference issues
      console.log("PhotoStrip: Session data persisted:", sessionRef.current.images.length, "photos");
    } else {
      console.warn("PhotoStrip: Invalid session in useEffect:", session);
      if (sessionRef.current) {
        console.log("PhotoStrip: Keeping persisted data:", sessionRef.current.images.length, "photos");
      }
    }
    // If session becomes invalid but we have persisted data, keep the persisted data
    // Never clear sessionRef.current once it has valid data
  }, [session]);
  
  // Use persisted session data, fallback to current session
  // Always prefer persisted data to prevent disappearing
  const currentSession = sessionRef.current || session;
  
  // Safety check - if no session data, return early
  // But only if we truly have no data (not just a temporary state)
  if (!currentSession || !currentSession.images || currentSession.images.length === 0) {
    // If we have persisted data but it's temporarily unavailable, show loading
    if (sessionRef.current) {
      // Wait a bit for data to be available
      return (
        <div className="min-h-screen bg-neutral-900 flex items-center justify-center">
          <div className="text-white">Loading photos...</div>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-neutral-900 flex items-center justify-center">
        <div className="text-white">No photos available</div>
      </div>
    );
  }
  
  const filterConfig = FILTERS[currentSession.style];

  const LOGO_URL = logoImg;
  const FOOTER_URL = footerImg;
  const BG_COLOR = "#fe4d13";

  // Debug: Log session data to ensure photos are present
  useEffect(() => {
    console.log("PhotoStrip session data:", {
      imagesCount: currentSession.images?.length,
      style: currentSession.style,
      images: currentSession.images,
      persisted: !!sessionRef.current
    });
  }, [currentSession]);

  // Helper to load an image source into an HTMLImageElement
  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous"; // Helpful if images are on different domains
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(e);
      img.src = src;
    });
  };

  const handleDownload = () => {
    if (!canvasRef.current || !isCanvasReady) return;
    const sessionToUse = sessionRef.current || session;
    const link = document.createElement('a');
    link.download = `jargon-booth-${sessionToUse.date}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  useEffect(() => {
    const generateStrip = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      try {
        // Use persisted session data
        const sessionToUse = sessionRef.current || session;
        
        // Validate that we have images
        if (!sessionToUse.images || sessionToUse.images.length === 0) {
          console.error("No images in session:", sessionToUse);
          return;
        }

        // Load all assets
        const [logoImg, footerImg, ...photoImgs] = await Promise.all([
          loadImage(LOGO_URL),
          loadImage(FOOTER_URL),
          ...sessionToUse.images.map(src => loadImage(src))
        ]);

        // Validate that photos loaded successfully
        if (photoImgs.length === 0) {
          console.error("Failed to load photos");
          return;
        }

        // Helper function to apply filter to an image using a temporary canvas
        const applyFilterToImage = async (img: HTMLImageElement, filterCss: string): Promise<HTMLImageElement> => {
          return new Promise((resolve) => {
            try {
              const tempCanvas = document.createElement('canvas');
              tempCanvas.width = img.width || img.naturalWidth || 640;
              tempCanvas.height = img.height || img.naturalHeight || 480;
              const tempCtx = tempCanvas.getContext('2d');
              if (!tempCtx) {
                console.warn("Could not get 2d context for filter");
                resolve(img);
                return;
              }
              
              // Apply CSS filter using canvas filter property (supported in modern browsers)
              try {
                tempCtx.filter = filterCss;
              } catch (e) {
                console.warn("Filter not supported, using original image:", e);
                resolve(img);
                return;
              }
              
              tempCtx.drawImage(img, 0, 0, tempCanvas.width, tempCanvas.height);
              
              // Create a new image from the filtered canvas
              const filteredImg = new Image();
              filteredImg.onload = () => resolve(filteredImg);
              filteredImg.onerror = () => {
                console.warn("Failed to load filtered image, using original");
                resolve(img);
              };
              filteredImg.src = tempCanvas.toDataURL('image/png');
            } catch (err) {
              console.error("Error applying filter:", err);
              resolve(img); // Fallback to original
            }
          });
        };

        // Apply filters to all photos
        const filteredPhotos = await Promise.all(
          photoImgs.map((img, idx) => {
            if (!img || img.width === 0 || img.height === 0) {
              console.error(`Photo ${idx} is invalid:`, img);
            }
            const sessionToUse = sessionRef.current || session;
            return applyFilterToImage(img, FILTERS[sessionToUse.style].css);
          })
        );

        const imgWidth = 640;
        const imgHeight = 480;
        const gap = 0; // No gap between photos - they should be connected vertically
        const sidePadding = 40; // Side padding to keep distance on left and right
        
        // Header/Footer heights based on aspect ratio or fixed size
        // Logo is wide, let's give it some breathing room
        const headerHeight = 220; 
        const footerHeight = 200;

        // Calculate total dimensions - include side padding
        const totalWidth = imgWidth + (sidePadding * 2);
        const totalHeight = headerHeight + (filteredPhotos.length * imgHeight) + footerHeight;

        canvas.width = totalWidth;
        canvas.height = totalHeight;

        // 1. Fill Background
        ctx.fillStyle = BG_COLOR;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 2. Draw Logo (Top Center)
        // Scale logo to fit width minus padding, maintaining aspect ratio
        const logoTargetWidth = totalWidth * 0.7; // 70% of strip width
        const logoAspectRatio = logoImg.width / logoImg.height;
        const logoTargetHeight = logoTargetWidth / logoAspectRatio;
        const logoX = (totalWidth - logoTargetWidth) / 2;
        const logoY = (headerHeight - logoTargetHeight) / 2;
        
        ctx.drawImage(logoImg, logoX, logoY, logoTargetWidth, logoTargetHeight);

        // 3. Draw Photos - no borders, connected together
        let currentY = headerHeight;
        
        filteredPhotos.forEach((img, idx) => {
          if (!img || (img.width === 0 && img.naturalWidth === 0)) {
            console.error(`Photo ${idx} is invalid, skipping`);
            return;
          }
          
          // Get actual image dimensions
          const sourceWidth = img.naturalWidth || img.width || imgWidth;
          const sourceHeight = img.naturalHeight || img.height || imgHeight;
          const sourceAspectRatio = sourceWidth / sourceHeight;
          const targetAspectRatio = imgWidth / imgHeight;
          
          // Calculate crop to fill the area completely (cover mode)
          let sourceX = 0, sourceY = 0, cropWidth = sourceWidth, cropHeight = sourceHeight;
          
          if (sourceAspectRatio > targetAspectRatio) {
            // Source is wider - crop width to match target aspect ratio
            cropWidth = sourceHeight * targetAspectRatio;
            sourceX = (sourceWidth - cropWidth) / 2;
          } else {
            // Source is taller - crop height to match target aspect ratio
            cropHeight = sourceWidth / targetAspectRatio;
            sourceY = (sourceHeight - cropHeight) / 2;
          }

          try {
            // Draw image filling the photo area with side padding - no vertical gaps, photos connect directly
            // Crop if necessary to fill the area completely (cover mode)
            ctx.drawImage(
              img, 
              sourceX, sourceY, cropWidth, cropHeight,  // Source rectangle (cropped)
              sidePadding, currentY, imgWidth, imgHeight // Destination rectangle (with side padding, no vertical gaps)
            );
          } catch (err) {
            console.error(`Error drawing photo ${idx}:`, err);
          }
          
          // Move to next photo position - no gap, photos are connected
          currentY += imgHeight;
        });

        // 4. Draw Footer Image (Bottom Center)
        // Adjust footer scaling
        const footerTargetWidth = totalWidth * 0.9;
        const footerAspectRatio = footerImg.width / footerImg.height;
        const footerTargetHeight = footerTargetWidth / footerAspectRatio;
        const footerX = (totalWidth - footerTargetWidth) / 2;
        
        // Position footer towards the bottom
        // We ensure it sits nicely in the allocated footerHeight area
        const footerY = currentY + (footerHeight - footerTargetHeight) / 2;
        
        ctx.drawImage(footerImg, footerX, footerY, footerTargetWidth, footerTargetHeight);

        // Generate download URL for QR code
        // Use data URL directly for QR code (works offline)
        // Note: Large data URLs may cause QR code generation issues
        try {
          const dataUrl = canvas.toDataURL('image/png');
          console.log("Generated data URL length:", dataUrl.length);
          // Set download URL - QR code will only show if URL is reasonable size
          setDownloadUrl(dataUrl);
        } catch (error) {
          console.error("Error generating download URL:", error);
          setDownloadUrl('');
        }
        
        setIsCanvasReady(true);

      } catch (err) {
        console.error("Failed to generate strip:", err);
        const sessionToUse = sessionRef.current || session;
        console.error("Session data:", sessionToUse);
        console.error("Images count:", sessionToUse.images?.length);
      }
    };

    generateStrip();
  }, [session]);

  return (
    <div className="min-h-screen bg-neutral-900 flex flex-col items-center justify-center p-4 overflow-y-auto">
      {/* White Logo at Top Center */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30">
        <img src={whiteLogo} alt="Logo" className="h-8 md:h-10 w-auto object-contain" />
      </div>
      
      <div className="flex flex-col md:flex-row gap-12 items-center max-w-6xl w-full justify-center mt-20">
        
        {/* The Strip Visual Preview */}
        {/* We recreate the look with CSS for the preview */}
        <div className="relative bg-[#fe4d13] p-4 shadow-[0_20px_60px_rgba(0,0,0,0.7)] transform rotate-1 animate-[slideUp_0.8s_ease-out] max-w-[320px] md:max-w-[380px]">
            {/* Header Logo */}
            <div className="flex justify-center py-6">
                <img src={LOGO_URL} alt="Jargon" className="w-3/4 object-contain" />
            </div>

            {/* Photos */}
            <div className="flex flex-col gap-4 items-center w-full">
                {currentSession.images && currentSession.images.length > 0 ? (
                    currentSession.images.map((img, idx) => (
                        img ? (
                            <div key={idx} className="bg-white p-1 shadow-sm w-full" style={{ minHeight: '120px' }}>
                                <img 
                                    src={img} 
                                    alt={`Shot ${idx + 1}`}
                                    className="w-full h-auto object-cover"
                                    style={{ 
                                        filter: filterConfig.css,
                                        display: 'block',
                                        minHeight: '100px'
                                    }}
                                    onError={(e) => {
                                        console.error(`Failed to load image ${idx}:`, img);
                                        const parent = e.currentTarget.parentElement;
                                        if (parent) {
                                            parent.innerHTML = `<div class="bg-black w-full h-32 flex items-center justify-center"><span class="text-white/50 text-xs">Photo ${idx + 1} failed to load</span></div>`;
                                        }
                                    }}
                                    onLoad={(e) => {
                                        console.log(`Image ${idx} loaded successfully, dimensions:`, {
                                            naturalWidth: e.currentTarget.naturalWidth,
                                            naturalHeight: e.currentTarget.naturalHeight
                                        });
                                    }}
                                />
                            </div>
                        ) : (
                            <div key={idx} className="bg-black w-full h-32 flex items-center justify-center">
                                <span className="text-white/50 text-xs">Photo {idx + 1} missing</span>
                            </div>
                        )
                    ))
                ) : (
                    <div className="bg-black w-full h-48 flex items-center justify-center">
                        <span className="text-white/50 text-sm">No photos available</span>
                    </div>
                )}
            </div>

            {/* Footer Graphic */}
            <div className="flex justify-center pt-8 pb-4">
                <img src={FOOTER_URL} alt="Friends" className="w-full object-contain" />
            </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-6 text-white max-w-sm">
          <h1 className="text-4xl font-serif text-[#fe4d13]">Ready!</h1>
          <p className="text-neutral-400">
            Your Jargon booth moments are captured in {filterConfig.name} style.
          </p>
          
          <div className="flex gap-4 mt-4">
            <button 
              onClick={handleDownload}
              disabled={!isCanvasReady}
              className={`flex-1 font-bold py-3 px-6 rounded-sm uppercase tracking-wider transition-colors
                ${isCanvasReady 
                    ? 'bg-[#fe4d13] hover:bg-[#e0400b] text-white cursor-pointer' 
                    : 'bg-neutral-700 text-neutral-500 cursor-wait'}
              `}
            >
              {isCanvasReady ? 'Download Strip' : 'Generating...'}
            </button>
            <button 
              onClick={onRetake}
              className="flex-1 border border-neutral-600 hover:border-neutral-400 text-neutral-300 hover:text-white py-3 px-6 rounded-sm uppercase tracking-wider transition-colors"
            >
              Retake
            </button>
          </div>
          
          {/* QR Code for downloading - Temporarily disabled for testing */}
          {/* {isCanvasReady && downloadUrl && downloadUrl.length > 0 && downloadUrl.length < 100000 && (
            <div className="mt-6 flex flex-col items-center gap-3">
              <p className="text-neutral-400 text-sm text-center">
                Scan to download
              </p>
              <div className="bg-white p-4 rounded-lg">
                <QRCodeSVG 
                  value={downloadUrl}
                  size={200}
                  level="M"
                  includeMargin={true}
                />
              </div>
            </div>
          )} */}
          
          {/* Hidden canvas used for generating the downloadable image */}
          <canvas ref={canvasRef} className="hidden" />
        </div>
      </div>
    </div>
  );
};
