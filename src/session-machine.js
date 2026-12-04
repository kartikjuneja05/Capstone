export const REST_SECONDS=15,PREPARE_SECONDS=5,RECOGNITION_SECONDS=3;
export function initialSession(queue,holdSeconds){return {phase:'prepare',remaining:PREPARE_SECONDS,index:0,queue,holdSeconds,recognizedSeconds:0,wrongSeconds:0,trackedSeconds:0,inRangeSeconds:0,accuracyTotal:0,accuracySamples:0,scoredSeconds:0,feedbackSignals:{},results:[],paused:false};}
export function advanceSession(state,dt,observation={}){
 if(state.paused||state.phase==='done')return state;
 const s={...state};
 if(['prepare','rest'].includes(s.phase)){
  s.remaining=Math.max(0,s.remaining-dt);
  if(s.remaining===0){if(s.phase==='rest'){if(s.index+1>=s.queue.length)s.phase='done';else{s.index++;s.phase='prepare';s.remaining=PREPARE_SECONDS;}}else{s.phase='recognize';s.recognizedSeconds=0;s.wrongSeconds=0;}}
  return s;
 }
 if(!observation.visible){s.recognizedSeconds=0;s.wrongSeconds+=dt;if(s.phase==='hold'&&s.wrongSeconds>=1.5){s.phase='recognize';s.recognizedSeconds=0;}return s;}
 if(s.phase==='recognize'){
  s.recognizedSeconds=observation.recognized&&observation.steady?s.recognizedSeconds+dt:0;
  if(s.recognizedSeconds>=RECOGNITION_SECONDS){s.phase='hold';s.remaining=s.holdSeconds;s.recognizedSeconds=0;s.wrongSeconds=0;}
  return s;
 }
 if(s.phase==='hold'){
  if(!observation.recognized){s.wrongSeconds+=dt;if(s.wrongSeconds>=1.5){s.phase='recognize';s.recognizedSeconds=0;}return s;}
  s.wrongSeconds=0;s.trackedSeconds+=dt;
  if(Array.isArray(observation.accuracyScores)&&observation.accuracyScores.length){s.accuracyTotal+=observation.accuracyScores.reduce((sum,score)=>sum+score,0);s.accuracySamples+=observation.accuracyScores.length;s.scoredSeconds+=dt;}
  if(Array.isArray(observation.feedbackSignals)&&observation.feedbackSignals.length){s.feedbackSignals={...s.feedbackSignals};for(const signal of observation.feedbackSignals){const prior=s.feedbackSignals[signal.id]||{...signal,seconds:0,totalDifference:0};s.feedbackSignals[signal.id]={...prior,seconds:prior.seconds+dt,totalDifference:prior.totalDifference+signal.difference*dt};}}
  if(observation.inRange)s.inRangeSeconds+=dt;
  // A recognized, reliably tracked pose completes its timed hold even while feedback
  // identifies alignment differences. ROM targets inform feedback and accuracy only.
  s.remaining=Math.max(0,s.remaining-dt);
  if(s.remaining===0)return finishEntry(s,'completed');
 }
 return s;
}
export function finishEntry(state,status='skipped'){
 const entry=state.queue[state.index];
 const coverage=state.holdSeconds?state.scoredSeconds/state.holdSeconds:0;
 const accuracy=status==='completed'&&coverage>=.5&&state.accuracySamples?Math.round(state.accuracyTotal/state.accuracySamples*10)/10:null;
 const feedback=Object.values(state.feedbackSignals).filter(signal=>state.trackedSeconds&&signal.seconds/state.trackedSeconds>=.5&&signal.totalDifference/signal.seconds>signal.tolerance).sort((a,b)=>b.totalDifference/b.seconds-a.totalDifference/a.seconds).slice(0,3).map(signal=>signal.message);
 return {...state,phase:'rest',remaining:REST_SECONDS,recognizedSeconds:0,wrongSeconds:0,trackedSeconds:0,inRangeSeconds:0,accuracyTotal:0,accuracySamples:0,scoredSeconds:0,feedbackSignals:{},results:[...state.results,{...entry,status,trackedSeconds:Math.round(state.trackedSeconds*10)/10,inRangeSeconds:Math.round(state.inRangeSeconds*10)/10,scoredSeconds:Math.round(state.scoredSeconds*10)/10,accuracy,accuracyCoverage:Math.round(coverage*100),feedback}]};
}
export function poseAccuracySummary(queue,results){
 const byPose=new Map(results.map(result=>[`${result.poseId}:${result.side}`,result]));
 const poseIds=[...new Set(queue.map(entry=>entry.poseId))];
 const poses=poseIds.map(poseId=>{
  const expected=queue.filter(entry=>entry.poseId===poseId).map(entry=>entry.side);
  const entries=expected.map(side=>byPose.get(`${poseId}:${side}`)).filter(Boolean);
  if(!entries.length||entries.some(entry=>entry.status==='skipped'))return {poseId,status:'skipped',accuracy:null};
  if(entries.some(entry=>!Number.isFinite(entry.accuracy)))return {poseId,status:'unscored',accuracy:null};
  return {poseId,status:'scored',accuracy:Math.round(entries.reduce((sum,entry)=>sum+entry.accuracy,0)/entries.length*10)/10,feedback:[...new Set(entries.flatMap(entry=>entry.feedback||[]))].slice(0,3)};
 });
 const scored=poses.filter(pose=>Number.isFinite(pose.accuracy));
 return {poses,accuracy:scored.length?Math.round(scored.reduce((sum,pose)=>sum+pose.accuracy,0)/scored.length*10)/10:null};
}
