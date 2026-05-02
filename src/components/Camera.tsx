import React, { useRef, useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera as CameraIcon, X, Check, RefreshCw, Send } from 'lucide-react';

interface CameraProps {
  onCapture: (imageBlob: Blob) => void;
  onClose: () => void;
  title: string;
}

export const Camera: React.FC<CameraProps> = ({ onCapture, onClose, title }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [loading, setLoading] = useState(true);

  const startCamera = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user', width: 640, height: 640 }, 
        audio: false 
      });
      setStream(s);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
      }
      setLoading(false);
    } catch (err) {
      console.error("Error accessing camera", err);
      alert("Please allow camera access to send a kiss! ❤️");
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    startCamera();
    return () => {
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [startCamera]);

  const capture = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            setCapturedBlob(blob);
            setCapturedImage(URL.createObjectURL(blob));
          }
        }, 'image/jpeg', 0.8);
      }
    }
  }, []);

  const handleSend = () => {
    if (capturedBlob) {
      onCapture(capturedBlob);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black flex flex-col font-sans"
    >
      <div className="flex items-center justify-between p-4 bg-black/50 backdrop-blur-md absolute top-0 w-full z-10">
        <button onClick={onClose} className="text-white p-2 hover:bg-white/10 rounded-full transition-colors">
          <X size={24} />
        </button>
        <h2 className="text-white font-display text-lg tracking-tight">{title}</h2>
        <div className="w-10"></div>
      </div>

      <div className="flex-1 relative flex items-center justify-center bg-zinc-900">
        {loading && (
          <div className="text-white flex flex-col items-center">
            <div className="w-10 h-10 border-4 border-romantic-500/30 border-t-romantic-500 rounded-full animate-spin mb-4"></div>
            <p className="text-sm opacity-50 font-medium">Opening lens...</p>
          </div>
        )}
        
        <AnimatePresence mode="wait">
          {!capturedImage ? (
            <motion.video
              key="video"
              ref={videoRef}
              autoPlay
              playsInline
              initial={{ scale: 1.1, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full h-full object-cover mirror-x"
            />
          ) : (
            <motion.img
              key="photo"
              src={capturedImage}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full h-full object-cover"
            />
          )}
        </AnimatePresence>
        
        <canvas ref={canvasRef} className="hidden" />
      </div>

      <div className="p-8 bg-black/80 backdrop-blur-xl flex items-center justify-center gap-12">
        {!capturedImage ? (
          <button
            onClick={capture}
            className="w-20 h-20 bg-white rounded-full border-4 border-romantic-300 flex items-center justify-center active:scale-95 transition-transform shadow-lg"
          >
            <div className="w-16 h-16 bg-white rounded-full border-2 border-black/10"></div>
          </button>
        ) : (
          <>
            <button
              onClick={() => {
                setCapturedImage(null);
                setCapturedBlob(null);
              }}
              className="w-16 h-16 bg-zinc-800 rounded-full text-white flex items-center justify-center hover:bg-zinc-700 transition-colors"
            >
              <RefreshCw size={24} />
            </button>
            <button
              onClick={handleSend}
              className="w-20 h-20 bg-romantic-500 rounded-full text-white flex items-center justify-center shadow-2xl shadow-romantic-500/40 hover:scale-105 active:scale-95 transition-all"
            >
              <Send size={32} className="ml-1" />
            </button>
          </>
        )}
      </div>

      <style>{`
        .mirror-x {
          transform: scaleX(-1);
        }
      `}</style>
    </motion.div>
  );
};
