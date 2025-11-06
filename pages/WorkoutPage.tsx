import React, { useState } from 'react';
import { Exercise, WorkoutSession } from '../types';
import ExerciseSelection from '../components/ExerciseSelection';
import PoseCanvas from '../components/PoseCanvas';
import WorkoutSummary from '../components/WorkoutSummary';

const availableExercises: Exercise[] = [
    { id: 'squats', name: 'Squats', description: 'A fundamental compound exercise that targets your thighs, hips, and glutes.', metValue: 5.0, type: 'reps' },
    { id: 'pushups', name: 'Push-ups', description: 'A classic bodyweight exercise that builds upper body strength in the chest, shoulders, and triceps.', metValue: 8.0, type: 'reps' },
    { id: 'lunges', name: 'Lunges', description: 'An excellent exercise for targeting the quadriceps, glutes, and hamstrings, improving balance.', metValue: 3.8, type: 'reps' },
    { id: 'plank', name: 'Plank', description: 'A core-strengthening isometric exercise that improves posture and stability.', metValue: 3.0, type: 'isometric' },
];

interface WorkoutPageProps {
    userData: { weight: number }; // User weight in kg for calorie calculation
}

const WorkoutPage: React.FC<WorkoutPageProps> = ({ userData }) => {
    const [workoutState, setWorkoutState] = useState<'selecting' | 'active' | 'summary'>('selecting');
    const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
    const [sessionSummary, setSessionSummary] = useState<WorkoutSession | null>(null);

    const handleSelectExercise = (exercise: Exercise) => {
        // --- CRITICAL FIX for Voice Feedback ---
        // Most browsers block speech synthesis until a user interaction.
        // This silent utterance on the *first* user click "unlocks" the audio context,
        // allowing the PoseCanvas to speak feedback later without being blocked.
        try {
            const silentUtterance = new SpeechSynthesisUtterance("");
            silentUtterance.volume = 0;
            speechSynthesis.speak(silentUtterance);
        } catch (e) {
            console.error("Could not initialize speech synthesis:", e);
        }
        // --- END OF FIX ---

        setSelectedExercise(exercise);
        setWorkoutState('active');
    };

    const handleWorkoutComplete = (session: WorkoutSession) => {
        setSessionSummary(session);
        setWorkoutState('summary');
    };

    const handleRestart = () => {
        setSelectedExercise(null);
        setSessionSummary(null);
        setWorkoutState('selecting');
    };

    const renderContent = () => {
        switch (workoutState) {
            case 'selecting':
                return <ExerciseSelection exercises={availableExercises} onSelect={handleSelectExercise} />;
            case 'active':
                if (selectedExercise) {
                    return <PoseCanvas exercise={selectedExercise} onWorkoutComplete={handleWorkoutComplete} userWeight={userData.weight} />;
                }
                return <p>Error: No exercise selected.</p>;
            case 'summary':
                if (sessionSummary) {
                    return <WorkoutSummary session={sessionSummary} onRestart={handleRestart} />;
                }
                return <p>Error: No session summary available.</p>;
            default:
                return null;
        }
    };

    return (
        <div>
            {renderContent()}
        </div>
    );
};

export default WorkoutPage;