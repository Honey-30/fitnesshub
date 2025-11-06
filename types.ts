export enum Gender {
  Male = 'male',
  Female = 'female',
}

export enum Goal {
  Lose = 'lose_weight',
  Maintain = 'maintain',
  Gain = 'gain_muscle',
}

export enum ActivityLevel {
  Sedentary = 'sedentary',
  Light = 'light',
  Moderate = 'moderate',
  Active = 'active',
  VeryActive = 'very_active',
}

export interface UserData {
  gender: Gender;
  age: number;
  height: number; // in cm
  weight: number; // in kg
  activityLevel: ActivityLevel;
  goal: Goal;
}

export interface MacronutrientInfo {
  protein: number;
  carbs: number;
  fat: number;
}

export interface BmiInfo {
  value: number;
  category: string;
}

export interface CalculationResults {
  bmi: BmiInfo;
  tdee: number;
  idealCalories: number;
  macros: MacronutrientInfo;
  waterIntake: number; // in ml
}

// New types for Macro Tracker
export interface FoodItem {
  id: string;
  name: string;
  // per 100g serving
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface LoggedFoodItem extends FoodItem {
  logId: string; // unique ID for the logged instance
  grams: number; 
}

// --- Workout Tracker Types ---

export interface Feedback {
    message: string; // For on-screen display
    voiceMessage: string; // For detailed voice-over
    type: 'critical' | 'adjustment' | 'positive' | 'info';
    problemLandmarks?: number[];
}

export interface AnalysisResult {
    feedback: Feedback;
    stage: string;
    repCounted: boolean;
    mistake: string | null;
    formScore: number;
}


// New types for Workout Tracker
export interface Exercise {
    id: string;
    name: string;
    description: string;
    metValue: number; // Metabolic Equivalent of Task for calorie calculation
    type: 'reps' | 'isometric';
}

export interface WorkoutSession {
    exercise: Exercise;
    cleanReps: number;
    mistakes: Record<string, number>;
    durationSeconds: number;
    caloriesBurned: number;
    timeHeldSeconds?: number;
    avgFormScore: number;
}


// Navigation type
export type Page = 'landing' | 'calculator' | 'results' | 'food-tracker' | 'water-tracker' | 'workout';