import React, { useState } from 'react';
import { Exercise } from '../types';
import { Activity } from 'lucide-react';

interface ExerciseSelectionProps {
  exercises: Exercise[];
  onSelect: (exercise: Exercise) => void;
}

const ExerciseSelection: React.FC<ExerciseSelectionProps> = ({ exercises, onSelect }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleSelect = (exercise: Exercise) => {
    setSelectedId(exercise.id);
    setTimeout(() => {
      onSelect(exercise);
    }, 350); // Match animation duration
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {exercises.map((exercise) => (
          <button
            key={exercise.id}
            onClick={() => handleSelect(exercise)}
            aria-pressed={selectedId === exercise.id}
            className={`group glass-card p-6 rounded-2xl glow-border hover:-translate-y-2.5 hover:scale-105 transition-all duration-300 transform flex flex-col items-center text-center space-y-4 shadow-lg hover:shadow-xl hover:shadow-blue-500/30 ${
              selectedId === exercise.id ? 'scale-90 opacity-0' : 'opacity-100'
            }`}
          >
            <div className="bg-blue-600/10 p-4 rounded-full group-hover:bg-blue-600/20 transition-colors">
                 <Activity className="w-10 h-10 text-blue-600" />
            </div>
            <h3 className="text-2xl font-bold font-spartan text-slate-900">{exercise.name}</h3>
            <p className="text-slate-600 text-sm flex-grow">{exercise.description}</p>
             <span className="inline-block bg-blue-600/90 text-white font-semibold py-2 px-4 rounded-full group-hover:bg-blue-600 transition-colors">
              Start Session
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default ExerciseSelection;