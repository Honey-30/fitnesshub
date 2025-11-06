import React, { useRef, useEffect, useState, useCallback } from 'react';
import { usePoseDetection } from '../hooks/usePoseDetection';
import drawingUtils from '@mediapipe/drawing_utils';
import mediaPipePose from '@mediapipe/pose';
import { analyzePose } from '../utils/poseAnalyzer';
import { Exercise, WorkoutSession, Feedback } from '../types';
import { CameraOff, Loader2, CheckCircle, AlertTriangle, Timer } from 'lucide-react';

interface PoseCanvasProps {
  exercise: Exercise;
  onWorkoutComplete: (session: WorkoutSession) => void;
  userWeight: number; // in kg
}

const FormGauge: React.FC<{ score: number }> = ({ score }) => {
    const color = score > 80 ? '#22c55e' : score > 50 ? '#eab308' : '#ef4444';
    const circumference = 2 * Math.PI * 28;
    const offset = circumference - (score / 100) * circumference;

    return (
        <div className="relative w-20 h-20">
            <svg className="w-full h-full" viewBox="0 0 60 60">
                <circle cx="30" cy="30" r="28" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="4" />
                <circle
                    cx="30"
                    cy="30"
                    r="28"
                    fill="none"
                    stroke={color}
                    strokeWidth="4"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    transform="rotate(-90 30 30)"
                    style={{ transition: 'stroke-dashoffset 0.3s ease-out, stroke 0.3s' }}
                />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xl font-bold text-white drop-shadow-md">{score}</span>
            </div>
        </div>
    );
};

const PoseCanvas: React.FC<PoseCanvasProps> = ({ exercise, onWorkoutComplete, userWeight }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [repCount, setRepCount] = useState(0);
  const [stage, setStage] = useState<string>(exercise.type === 'reps' ? 'up' : 'holding');
  const [feedback, setFeedback] = useState<Feedback>({ message: 'Get into position', voiceMessage: 'Get into position.', type: 'info' });
  
  const [startTime] = useState(Date.now());
  const [mistakes, setMistakes] = useState<Record<string, number>>({});
  
  const [formScore, setFormScore] = useState(100);
  const [formScores, setFormScores] = useState<number[]>([]);
  
  const [timer, setTimer] = useState(0);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  
  const lastSpokenTimeRef = useRef(0);
  const lastSpokenMessageRef = useRef('');


  const speak = useCallback((text: string, isHighPriority: boolean) => {
    if (!text || !voicesLoaded || !speechSynthesis) return;

    if (isHighPriority) {
        speechSynthesis.cancel();
    } else if (speechSynthesis.speaking) {
        return; 
    }
    
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices();
    const femaleVoice = voices.find(v => v.name.includes('Google US English') && v.name.includes('Female'));
    utterance.voice = femaleVoice || voices[0];
    utterance.rate = 1.1;
    speechSynthesis.speak(utterance);
  }, [voicesLoaded]);

  // Robust voice loading check & Keep-alive
  useEffect(() => {
    let keepAliveInterval: number | null = null;
    let voiceCheckInterval: number | null = null;

    const checkVoices = () => {
      if (speechSynthesis.getVoices().length > 0) {
        setVoicesLoaded(true);
        if (voiceCheckInterval) clearInterval(voiceCheckInterval);
        
        // Start keep-alive only after voices are loaded
        if (keepAliveInterval) clearInterval(keepAliveInterval);
        keepAliveInterval = window.setInterval(() => {
          if (!speechSynthesis.speaking) {
            speechSynthesis.resume();
          }
        }, 10000);

      }
    };
    
    checkVoices();
    speechSynthesis.onvoiceschanged = checkVoices;
    if (!voicesLoaded) {
      voiceCheckInterval = window.setInterval(checkVoices, 250);
    }

    return () => {
      speechSynthesis.onvoiceschanged = null;
      if (voiceCheckInterval) clearInterval(voiceCheckInterval);
      if (keepAliveInterval) clearInterval(keepAliveInterval);
      speechSynthesis.cancel();
    };
  }, [voicesLoaded]);

  // State-driven effect for speaking feedback
  useEffect(() => {
    if (!feedback || !feedback.voiceMessage) return;

    const now = Date.now();
    const isCritical = feedback.type === 'critical';
    const isRepCount = feedback.message === 'Great Rep!';
    const isHighPriority = isCritical || isRepCount;
    
    // This is the core bug fix: Prevent re-speaking the same message.
    // A high-priority message should only be spoken once when it first appears.
    // A throttled message should also only be spoken once.
    if (lastSpokenMessageRef.current === feedback.voiceMessage && !isRepCount) {
        return;
    }

    if (isHighPriority) {
        speak(feedback.voiceMessage, true);
        lastSpokenTimeRef.current = now;
        lastSpokenMessageRef.current = feedback.voiceMessage;
    } else if (now - lastSpokenTimeRef.current > 3000) { // Throttle non-critical
        speak(feedback.voiceMessage, false);
        lastSpokenTimeRef.current = now;
        lastSpokenMessageRef.current = feedback.voiceMessage;
    }
  }, [feedback, speak]);

  const onResults = useCallback((results: any) => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    if (results.poseLandmarks) {
      const analysis = analyzePose(exercise, results.poseLandmarks, stage);
      
      setFormScore(analysis.formScore);
      setFeedback(analysis.feedback);
      
      if (exercise.type === 'reps' && (stage === 'down' || stage.includes('_down'))) {
          setFormScores(prev => [...prev, analysis.formScore]);
      } else if (exercise.type === 'isometric' && stage === 'holding') {
          setFormScores(prev => [...prev, analysis.formScore]);
      }
      
      const landmarkStyle = (index: number) => ({
          color: analysis.feedback.problemLandmarks?.includes(index) ? '#ef4444' : '#0ea5e9', // red : sky-500
          fillColor: analysis.feedback.problemLandmarks?.includes(index) ? '#ef4444' : '#2563eb', // red : blue-600
          lineWidth: 2,
          radius: analysis.feedback.problemLandmarks?.includes(index) ? 6 : 4,
      });

      drawingUtils.drawConnectors(ctx, results.poseLandmarks, mediaPipePose.POSE_CONNECTIONS, { color: '#38bdf8', lineWidth: 4 }); // sky-400
      drawingUtils.drawLandmarks(ctx, results.poseLandmarks, { 
          color: (data: any) => landmarkStyle(data.index).color,
          fillColor: (data: any) => landmarkStyle(data.index).fillColor,
          lineWidth: landmarkStyle(0).lineWidth,
          radius: (data: any) => landmarkStyle(data.index).radius,
      });
      
      if (analysis.stage !== stage) {
          setStage(analysis.stage);
          // When stage changes, clear the last spoken message to allow new context-relevant feedback.
          lastSpokenMessageRef.current = '';
      }
      if (analysis.repCounted) {
          setRepCount(prev => prev + 1);
          // On a successful rep, clear last spoken to allow "Excellent Form!" on the next rep.
          lastSpokenMessageRef.current = '';
      }
      if (analysis.mistake) setMistakes(prev => ({ ...prev, [analysis.mistake!]: (prev[analysis.mistake!] || 0) + 1 }));
    }
    ctx.restore();
  }, [stage, exercise, formScores]);

  const { isInitializing, error } = usePoseDetection({ onResults, videoRef, canvasRef, active: true });
  
  // Timer for isometric exercises
  useEffect(() => {
      let interval: number | undefined;
      if (exercise.type === 'isometric' && stage === 'holding' && !isInitializing && !error) {
          interval = window.setInterval(() => setTimer(prev => prev + 1), 1000);
      }
      return () => clearInterval(interval);
  }, [exercise.type, stage, isInitializing, error]);

  const handleFinish = () => {
    speechSynthesis.cancel();
    const durationSeconds = Math.round((Date.now() - startTime) / 1000);
    const caloriesBurned = (exercise.metValue * userWeight * (durationSeconds / 3600));
    const avgFormScore = formScores.length > 0 ? Math.round(formScores.reduce((a, b) => a + b, 0) / formScores.length) : 100;
    
    const session: WorkoutSession = {
      exercise,
      cleanReps: repCount,
      mistakes,
      durationSeconds,
      caloriesBurned: parseFloat(caloriesBurned.toFixed(2)),
      avgFormScore,
      ...(exercise.type === 'isometric' && { timeHeldSeconds: timer }),
    };
    onWorkoutComplete(session);
  };
  
  const getFeedbackStyles = () => {
    switch(feedback.type) {
        case 'critical': return { bg: 'bg-red-600/90', text: 'text-white', icon: <AlertTriangle /> };
        case 'adjustment': return { bg: 'bg-yellow-500/90', text: 'text-black', icon: <AlertTriangle /> };
        case 'positive': return { bg: 'bg-green-600/90', text: 'text-white', icon: <CheckCircle /> };
        default: return { bg: 'bg-slate-900/80', text: 'text-white', icon: null };
    }
  }
  
  const feedbackStyles = getFeedbackStyles();

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-4 animate-fade-in-up">
        <div className="relative w-full aspect-video bg-slate-200 rounded-2xl shadow-2xl border border-slate-300 overflow-hidden">
            <video ref={videoRef} className="hidden" autoPlay playsInline></video>
            <canvas ref={canvasRef} width={640} height={480} className="w-full h-full object-cover"></canvas>
            
            {isInitializing && ( <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 text-slate-800"><Loader2 className="w-12 h-12 animate-spin text-blue-600 mb-4" /><p>Starting camera...</p></div> )}
            {error && ( <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-100/90 text-red-800 p-4 text-center"><CameraOff className="w-12 h-12 text-red-600 mb-4" /><p className="text-lg font-semibold mb-2">Camera Error</p><p className="text-sm text-red-700">{error}</p></div> )}

            {!isInitializing && !error && (
                <>
                    <div 
                      key={feedback.message} 
                      className={`absolute top-4 left-4 p-2 px-4 rounded-full font-semibold text-lg flex items-center gap-2 backdrop-blur-sm shadow-lg animate-pop-in ${feedbackStyles.bg} ${feedbackStyles.text} ${feedback.type === 'critical' ? 'animate-pulse-bg' : ''}`}
                    >
                       {feedbackStyles.icon} <span>{feedback.message}</span>
                    </div>
                    <div className="absolute top-4 right-4 bg-slate-900/70 backdrop-blur-sm p-2 rounded-2xl">
                       <FormGauge score={formScore} />
                       <p className="text-xs font-semibold text-slate-200 mt-1 text-center">FORM</p>
                    </div>
                    <div className="absolute bottom-4 right-4 text-center bg-slate-900/70 backdrop-blur-sm p-4 rounded-2xl">
                        {exercise.type === 'reps' ? (
                            <>
                                <p key={repCount} className={`text-white font-spartan font-bold text-7xl drop-shadow-lg ${repCount > 0 ? 'animate-rep-count' : 'animate-pop-in'}`}>{repCount}</p>
                                <p className="text-slate-200 font-semibold text-xl -mt-2">REPS</p>
                            </>
                        ) : (
                             <>
                                <p key={timer} className="text-white font-spartan font-bold text-7xl drop-shadow-lg animate-tick-down">{timer}</p>
                                <p className="text-slate-200 font-semibold text-xl -mt-2 flex items-center justify-center gap-2"><Timer size={20}/> TIME</p>
                            </>
                        )}
                    </div>
                </>
            )}
        </div>
        <button onClick={handleFinish} disabled={isInitializing || !!error} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg transition duration-300 disabled:bg-slate-400 disabled:cursor-not-allowed text-lg shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40">
            Finish Workout
        </button>
    </div>
  );
};

export default PoseCanvas;