import React from 'react';
import { GlassWater, Bot } from 'lucide-react';

interface WaterTrackerProps {
  targetMl: number;
  consumedMl: number;
  onAddWater: (amount: number) => void;
}

const WaterTracker: React.FC<WaterTrackerProps> = ({ targetMl, consumedMl, onAddWater }) => {
  const percentage = targetMl > 0 ? Math.min((consumedMl / targetMl) * 100, 100) : 0;

  return (
    <div className="glass-card p-6 rounded-2xl space-y-6">
      <h3 className="text-xl font-bold font-spartan text-slate-900">Water Intake</h3>
      
      <div className="relative w-full h-24 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shadow-inner">
        <div 
            className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-blue-600 to-sky-400 transition-all duration-700 ease-out" 
            style={{ 
                transform: `scaleY(${percentage / 100})`,
                transformOrigin: 'bottom'
            }}
        >
        </div>
        
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-3xl font-bold text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.2)]">{Math.round(percentage)}%</span>
            <span className="text-sm text-slate-100 drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)]">{consumedMl} / {targetMl} ml</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 pt-2">
        <button 
          onClick={() => onAddWater(250)}
          className="flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-700 font-semibold py-2 px-4 rounded-md transition-all duration-300 transform active:scale-95 border border-slate-300"
          aria-label="Add 250 milliliters of water"
        >
          <GlassWater size={18} /> Add Glass
        </button>
        <button 
          onClick={() => onAddWater(500)}
          className="flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-700 font-semibold py-2 px-4 rounded-md transition-all duration-300 transform active:scale-95 border border-slate-300"
          aria-label="Add 500 milliliters of water"
        >
          <Bot size={18} /> Add Bottle
        </button>
      </div>
    </div>
  );
};

export default WaterTracker;