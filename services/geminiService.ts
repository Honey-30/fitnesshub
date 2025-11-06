import { GoogleGenAI } from "@google/genai";
import { UserData, CalculationResults, WorkoutSession } from '../types';

const getGoalDescription = (goal: string) => {
    switch(goal) {
        case 'lose_weight': return 'lose weight';
        case 'gain_muscle': return 'gain muscle and strength';
        case 'maintain': return 'maintain their current weight';
    }
    return '';
}

export const getFitnessTips = async (
  userData: UserData,
  results: CalculationResults
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const goalDescription = getGoalDescription(userData.goal);
  
  const systemInstruction = `You are 'Atlas', an expert-level AI strength and conditioning coach. You are positive, encouraging, and precise. Your task is to write a brief, encouraging, and highly actionable summary for a user based on their personalized fitness and nutrition plan.

Structure your response in Markdown.
1.  Start with a positive and motivational opening sentence acknowledging their goal.
2.  Create a section titled "**Your Action Plan**".
3.  Under "Your Action Plan", provide 3-4 bullet points with practical tips tailored to their plan and goal.
4.  Include one specific nutrition tip.
5.  Include one specific exercise or activity tip.
6.  Include one lifestyle tip.
7.  Keep the tone professional, inspiring, and easy to understand. Do not give medical advice.`;
  
  const contents = `A user has just calculated their personalized fitness and nutrition plan.

Here is their data:
- Gender: ${userData.gender}
- Age: ${userData.age} years old
- Goal: To ${goalDescription}
- Activity Level: ${userData.activityLevel}
- BMI: ${results.bmi.value} (${results.bmi.category})

Here is their calculated daily plan:
- Calorie Target: ${results.idealCalories} kcal
- Protein: ${results.macros.protein}g
- Carbohydrates: ${results.macros.carbs}g
- Fat: ${results.macros.fat}g
- Water Intake: ${results.waterIntake}ml
`;

  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        config: {
            systemInstruction: systemInstruction,
        }
    });
    return response.text;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Could not retrieve AI-powered tips. The generative model may be unavailable.");
  }
};

export const getWorkoutAnalysis = async (session: WorkoutSession): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const systemInstruction = `You are 'Atlas', an expert AI fitness coach. You are positive and encouraging. A user just finished a workout. Your task is to provide a brief, actionable summary of their performance in Markdown.
    1.  Start with an encouraging sentence about their effort.
    2.  Create a "**Performance Insights**" section.
    3.  Under this section, identify the single biggest area for improvement based on their most frequent mistake.
    4.  Provide one simple, actionable cue (e.g., "focus on keeping your chest up") to help them fix this one issue.
    5.  End with a motivational quote about consistency or improvement.
    Do not be overly technical. Focus on the most important fix.`;

    const mistakeSummary = Object.entries(session.mistakes)
        .sort(([, a], [, b]) => b - a)
        .map(([mistake, count]) => `- ${mistake}: ${count} times`)
        .join('\n');
    
    const isIsometric = session.exercise.type === 'isometric';

    const contents = `The user completed a workout session with the following results:
- Exercise: ${session.exercise.name}
${isIsometric 
    ? `- Time Held: ${session.timeHeldSeconds} seconds` 
    : `- Clean Reps: ${session.cleanReps}`
}
- Average Form Score: ${session.avgFormScore}/100
- Duration: ${session.durationSeconds} seconds
- Mistakes Logged:\n${mistakeSummary || "- No significant mistakes logged. Great job!"}
`;
    
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: contents,
            config: {
                systemInstruction: systemInstruction,
            }
        });
        return response.text;
    } catch (error) {
        console.error("Error calling Gemini API for workout analysis:", error);
        throw new Error("Could not retrieve AI workout analysis.");
    }
};

export const chatWithAI = async (session: WorkoutSession, messageHistory: { role: string; parts: string }[], newMessage: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const mistakeSummary = Object.entries(session.mistakes)
        .map(([mistake, count]) => `${mistake} (${count} times)`)
        .join(', ');
        
    const isIsometric = session.exercise.type === 'isometric';

    const systemInstruction = `You are 'Atlas', a friendly and knowledgeable AI fitness coach. You are having a conversation with a user who just finished a workout.
    
    Here is the context of their completed workout:
    - Exercise: ${session.exercise.name}
    ${isIsometric 
        ? `- Time Held: ${session.timeHeldSeconds} seconds` 
        : `- Clean Reps: ${session.cleanReps}`
    }
    - Average Form Score: ${session.avgFormScore}/100
    - Mistakes Made: ${mistakeSummary || "None"}
    - Duration: ${session.durationSeconds} seconds
    
    Answer the user's questions based on this context. Be concise, helpful, and maintain a positive, encouraging tone. If the question is unrelated to fitness, politely steer the conversation back to their workout. Do not give medical advice.`;

    try {
        const chat = ai.chats.create({
          model: 'gemini-2.5-flash',
          config: { systemInstruction: systemInstruction },
        });
        
        const response = await chat.sendMessage({ message: newMessage });
        return response.text;

    } catch (error) {
        console.error("Error in AI Chat:", error);
        throw new Error("The AI chat is currently unavailable.");
    }
};