import { NormalizedLandmark } from '@mediapipe/pose';
import { AnalysisResult, Feedback } from '../types';

type Landmark = NormalizedLandmark;

export const calculateAngle = (a: Landmark, b: Landmark, c: Landmark): number => {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs(radians * 180.0 / Math.PI);
  if (angle > 180.0) {
    angle = 360 - angle;
  }
  return angle;
};

const analyzeSquat = (landmarks: Landmark[], currentStage: string): AnalysisResult => {
    let feedback: Feedback = { message: '', voiceMessage: '', type: 'info', problemLandmarks: [] };
    let mistake: string | null = null;
    let stage = currentStage, repCounted = false, formScore = 100;
    
    const [leftHip, leftKnee, leftAnkle, leftShoulder] = [landmarks[23], landmarks[25], landmarks[27], landmarks[11]];
    const [rightHip, rightKnee, rightAnkle, rightShoulder] = [landmarks[24], landmarks[26], landmarks[28], landmarks[12]];

    if (leftHip.visibility < 0.8 || rightHip.visibility < 0.8 || leftKnee.visibility < 0.8 || rightKnee.visibility < 0.8) {
        return { feedback: { message: 'Stand further away', voiceMessage: 'I can\'t see you clearly. Please stand further away from the camera.', type: 'critical', problemLandmarks: [] }, stage, repCounted, mistake: 'Poor Visibility', formScore: 0 };
    }

    const avgKneeAngle = (calculateAngle(leftHip, leftKnee, leftAnkle) + calculateAngle(rightHip, rightKnee, rightAnkle)) / 2;
    const avgHipAngle = (calculateAngle(leftShoulder, leftHip, leftKnee) + calculateAngle(rightShoulder, rightHip, rightKnee)) / 2;

    if (avgHipAngle > 160 && avgKneeAngle > 160) stage = 'up';
    
    if (stage === 'down' || (avgHipAngle < 160 && currentStage === 'up')) {
        const torsoAngle = Math.atan2(leftShoulder.y - leftHip.y, leftShoulder.x - leftHip.x);
        const shinAngle = Math.atan2(leftKnee.y - leftAnkle.y, leftKnee.x - leftAnkle.x);
        const torsoShinAngleDiff = Math.abs((torsoAngle - shinAngle) * (180 / Math.PI));
        
        // Knee Valgus check: Knees should be outside ankles horizontally.
        const leftKneeValgus = leftKnee.x > leftAnkle.x;
        const rightKneeValgus = rightKnee.x < rightAnkle.x;

        if (torsoShinAngleDiff > 50) {
            mistake = "Chest Falling"; formScore -= 40; 
            feedback = { message: "Keep Chest Up", voiceMessage: "Try to keep your chest up and your back straight. Imagine showing the logo on your shirt to the wall in front of you.", type: 'critical', problemLandmarks: [11, 12, 23, 24] };
        } else if (leftKneeValgus || rightKneeValgus) { 
            mistake = "Knee Valgus"; formScore -= 30;
            feedback = { message: "Knees Inward", voiceMessage: "Focus on pushing your knees out, away from each other. They should track in line with your toes.", type: 'critical', problemLandmarks: [25, 26] };
        } else if (leftHip.y > leftKnee.y && rightHip.y > rightKnee.y) {
            mistake = "Not Deep Enough"; formScore -= 20;
            feedback = { message: "Go Deeper", voiceMessage: "Try to go deeper. Your hips should be parallel with or lower than your knees.", type: 'adjustment', problemLandmarks: [23, 24] };
        } else {
            feedback = { message: "Excellent Form!", voiceMessage: "Excellent form, keep it steady!", type: 'positive' };
        }
    }

    if (avgHipAngle < 100 && avgKneeAngle < 100 && currentStage === 'up') {
        stage = 'down'; 
        feedback = { message: 'Down...', voiceMessage: 'Down.', type: 'info' };
    } else if (stage === 'up' && currentStage === 'down') {
        if (formScore > 80) { 
            repCounted = true; 
            feedback = { message: 'Great Rep!', voiceMessage: 'That was a perfect rep. Keep it up!', type: 'positive' };
        } else {
            feedback = { message: `Fix Form: ${mistake}`, voiceMessage: `That rep didn't count. Let's fix your ${mistake === 'Chest Falling' ? 'chest position' : 'knee alignment'}.`, type: 'critical', problemLandmarks: feedback.problemLandmarks };
        }
    }
    
    return { feedback, stage, repCounted, mistake, formScore };
};

const analyzePushup = (landmarks: Landmark[], currentStage: string): AnalysisResult => {
    let feedback: Feedback = { message: '', voiceMessage: '', type: 'info' };
    let mistake: string | null = null;
    let stage = currentStage, repCounted = false, formScore = 100;

    const [leftShoulder, leftElbow, leftWrist, leftHip, leftAnkle] = [landmarks[11], landmarks[13], landmarks[15], landmarks[23], landmarks[27]];
    const [rightShoulder, rightElbow, rightWrist, rightHip, rightAnkle] = [landmarks[12], landmarks[14], landmarks[16], landmarks[24], landmarks[28]];

    if (leftShoulder.visibility < 0.8 || leftElbow.visibility < 0.8 || leftHip.visibility < 0.8) {
         return { feedback: { message: 'Position side to camera', voiceMessage: 'I can\'t see you clearly. Please position your side to the camera.', type: 'critical' }, stage, repCounted, mistake: 'Poor Visibility', formScore: 0 };
    }
    
    const avgElbowAngle = (calculateAngle(leftShoulder, leftElbow, leftWrist) + calculateAngle(rightShoulder, rightElbow, rightWrist)) / 2;
    const avgBodyAngle = (calculateAngle(leftShoulder, leftHip, leftAnkle) + calculateAngle(rightShoulder, rightHip, rightAnkle)) / 2;

    if (avgElbowAngle > 160) stage = 'up';

    if (avgBodyAngle < 160) {
        mistake = "Hip Sag"; formScore -= 50; 
        feedback = { message: "Hips Sagging", voiceMessage: "Engage your core to lift your hips. Your body should form a straight line from your head to your heels.", type: 'critical', problemLandmarks: [23, 24] };
    } else if (stage === 'down' || (avgElbowAngle < 160 && currentStage === 'up')) {
        if (avgElbowAngle < 90) {
             feedback = { message: "Excellent Depth!", voiceMessage: "Great depth!", type: 'positive' };
        } else {
            mistake = "Not Deep Enough"; formScore -= 25;
            feedback = { message: "Lower Chest", voiceMessage: "Go lower. Your chest should almost touch the floor.", type: 'adjustment', problemLandmarks: [11, 12] };
        }
    }
    
    if (avgElbowAngle < 90 && currentStage === 'up') {
        stage = 'down'; 
        feedback = { message: 'Down...', voiceMessage: 'Down.', type: 'info' };
    } else if (stage === 'up' && currentStage === 'down') {
        if (formScore > 70) {
            repCounted = true; 
            feedback = { message: 'Great Rep!', voiceMessage: 'Great rep!', type: 'positive' };
        } else {
             feedback = { message: `Fix Form: ${mistake}`, voiceMessage: `That rep didn't count. Let's focus on your ${mistake === 'Hip Sag' ? 'hip alignment' : 'depth'}.`, type: 'critical', problemLandmarks: feedback.problemLandmarks };
        }
    }
    return { feedback, stage, repCounted, mistake, formScore };
};

const analyzeLunge = (landmarks: Landmark[], currentStage: string): AnalysisResult => {
    let feedback: Feedback = { message: '', voiceMessage: '', type: 'info' };
    let mistake: string | null = null;
    let stage = currentStage, repCounted = false, formScore = 100;

    const [leftHip, leftKnee, leftAnkle, leftShoulder] = [landmarks[23], landmarks[25], landmarks[27], landmarks[11]];
    const [rightHip, rightKnee, rightAnkle, rightShoulder] = [landmarks[24], landmarks[26], landmarks[28], landmarks[12]];

    if (leftKnee.visibility < 0.8 || rightKnee.visibility < 0.8) {
         return { feedback: { message: 'Position side to camera', voiceMessage: 'Position your side to the camera so I can see you clearly.', type: 'critical' }, stage, repCounted, mistake: 'Poor Visibility', formScore: 0 };
    }
    
    const leftKneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
    const rightKneeAngle = calculateAngle(rightHip, rightKnee, rightAnkle);
    
    const isLeftLegForward = leftAnkle.x < rightAnkle.x;
    const [frontKnee, frontAnkle] = isLeftLegForward ? [leftKnee, leftAnkle] : [rightKnee, rightAnkle];
    const frontKneeAngle = isLeftLegForward ? leftKneeAngle : rightKneeAngle;
    
    if (frontKneeAngle > 160) {
        stage = 'up';
    } else { // In lunge position
        if (frontKnee.x < frontAnkle.x) {
            mistake = "Knee Over Toes"; formScore -= 40; 
            feedback = { message: "Knee Past Toes", voiceMessage: "Shift your weight back. Your front knee should not go past your toes.", type: 'critical', problemLandmarks: [isLeftLegForward ? 25 : 26] };
        } else if (frontKneeAngle < 80 || frontKneeAngle > 100) {
            mistake = "Incorrect Depth"; formScore -= 30; 
            feedback = { message: "Check Depth", voiceMessage: "Aim for a 90-degree angle in both your front and back knees.", type: 'adjustment', problemLandmarks: [isLeftLegForward ? 25 : 26] };
        } else {
            feedback = { message: "Great Form!", voiceMessage: "Excellent form!", type: 'positive' };
        }
    }

    if (frontKneeAngle < 100 && currentStage === 'up') {
        stage = isLeftLegForward ? 'left_down' : 'right_down';
        feedback = { message: 'Down...', voiceMessage: 'Down.', type: 'info' };
    } else if (stage === 'up' && (currentStage === 'left_down' || currentStage === 'right_down')) {
        if (formScore > 70) {
            repCounted = true; 
            feedback = { message: 'Great Rep!', voiceMessage: 'Great rep!', type: 'positive' };
        } else {
            feedback = { message: `Fix Form: ${mistake}`, voiceMessage: `Let's work on that lunge form. ${mistake === 'Knee Over Toes' ? 'Keep your knee back' : 'Watch your depth'}.`, type: 'critical', problemLandmarks: feedback.problemLandmarks };
        }
    }
    
    return { feedback, stage, repCounted, mistake, formScore };
};

const analyzePlank = (landmarks: Landmark[]): AnalysisResult => {
    let feedback: Feedback = { message: '', voiceMessage: '', type: 'info' };
    let mistake: string | null = null;
    let formScore = 100;
    
    const [leftShoulder, leftHip, leftAnkle] = [landmarks[11], landmarks[23], landmarks[27]];

    if (leftShoulder.visibility < 0.8 || leftHip.visibility < 0.8 || leftAnkle.visibility < 0.8) {
        return { feedback: { message: 'Position side to camera', voiceMessage: 'I need a clear side view to check your plank form.', type: 'critical' }, stage: 'holding', repCounted: false, mistake: 'Poor Visibility', formScore: 0 };
    }
    
    const bodyAngle = calculateAngle(leftShoulder, leftHip, leftAnkle);
    
    if (bodyAngle > 170) {
        feedback = { message: "Perfect Form!", voiceMessage: "Perfect form, keep holding strong!", type: 'positive' };
    } else if (bodyAngle < 155) {
        mistake = "Hips Too Low (Sagging)"; formScore -= 30;
        feedback = { message: "Hips Sagging", voiceMessage: "Engage your core and glutes to lift your hips. Don't let your back sag.", type: 'critical', problemLandmarks: [23] };
    } else {
        mistake = "Hips Too High"; formScore -= 30;
        feedback = { message: "Hips Too High", voiceMessage: "Lower your hips to form a straight line from your shoulders to your ankles.", type: 'adjustment', problemLandmarks: [23] };
    }

    return { feedback, stage: 'holding', repCounted: false, mistake, formScore };
};

export const analyzePose = (
    exercise: { id: string, type: string },
    landmarks: NormalizedLandmark[],
    currentStage: string 
): AnalysisResult => {
    switch (exercise.id) {
        case 'squats':
            return analyzeSquat(landmarks, currentStage);
        case 'pushups':
            return analyzePushup(landmarks, currentStage);
        case 'lunges':
            return analyzeLunge(landmarks, currentStage);
        case 'plank':
            return analyzePlank(landmarks);
        default:
             return { 
                feedback: { message: 'Unknown exercise', voiceMessage: 'Unknown exercise selected.', type: 'info' }, 
                stage: currentStage, 
                repCounted: false, 
                mistake: null, 
                formScore: 0 
            };
    }
};