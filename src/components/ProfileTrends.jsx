import React from 'react';
import {ROM_EXERCISES} from '../rom.js';
import {POSES} from '../routines.js';

const LABELS={shoulder:'Shoulder angle',elbow:'Elbow angle',hip:'Hip angle',knee:'Knee angle',hipAbduction:'Thigh spread'};
const dateLabel=value=>new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});

function TrendChart({points,unit='°',empty}){
 if(!points.length)return <p className="profile-empty chart-empty">{empty}</p>;
 const width=640,height=190,pad={top:14,right:14,bottom:32,left:42};
 const values=points.map(point=>point.value),min=Math.min(...values),max=Math.max(...values),span=max-min||1;
 const times=points.map(point=>Date.parse(point.date)),first=Math.min(...times),last=Math.max(...times),timeSpan=last-first||1;
 const x=time=>pad.left+(time-first)/timeSpan*(width-pad.left-pad.right),y=value=>height-pad.bottom-(value-min)/span*(height-pad.top-pad.bottom);
 const ordered=[...points].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)),coords=ordered.map(point=>`${x(Date.parse(point.date))},${y(point.value)}`).join(' ');
 return <div className="trend-chart"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Trend from ${ordered.length} saved records, measured in ${unit}`}>
  {[0,.5,1].map((fraction,index)=>{const value=max-(max-min)*fraction,yy=pad.top+(height-pad.top-pad.bottom)*fraction;return <g key={index}><line x1={pad.left} x2={width-pad.right} y1={yy} y2={yy} className="chart-grid"/><text x={pad.left-7} y={yy+4} textAnchor="end" className="chart-axis">{Math.round(value)}{unit}</text></g>;})}
  {ordered.length>1&&<polyline points={coords} fill="none" className="chart-line"/>}
  {ordered.map((point,index)=><circle key={`${point.date}-${index}`} cx={x(Date.parse(point.date))} cy={y(point.value)} r="4" className="chart-point"><title>{dateLabel(point.date)}: {Math.round(point.value)}{unit}</title></circle>)}
  <text x={pad.left} y={height-7} className="chart-axis">{dateLabel(first)}</text><text x={width-pad.right} y={height-7} textAnchor="end" className="chart-axis">{dateLabel(last)}</text>
 </svg><p className="chart-range">{ordered.length} {ordered.length===1?'record':'records'} · {Math.round(ordered.at(-1).value)}{unit} latest</p></div>;
}

function ROMSeries(history){
 const series=[];
 for(const [exerciseId,exercise] of Object.entries(ROM_EXERCISES))for(const side of ['left','right'])for(const metric of Object.keys(exercise.keys)){
  const points=history.flatMap(item=>{const value=item.measurements?.[`${exerciseId}:${side}`]?.values?.[metric];return Number.isFinite(value)?[{date:item.createdAt,value}]:[];});
  series.push({id:`${exerciseId}:${side}:${metric}`,title:`${exercise.title} · ${side}`,label:LABELS[metric]||metric,points});
 }
 return series;
}

export function ROMImprovements({history,onBack}){
 return <div className="profile-page"><div className="profile-heading"><button className="text-button" onClick={onBack}>← Profile</button><p className="eyebrow">YOUR TRENDS</p><h1>ROM improvements</h1><p>Each retaken assessment adds a dated point for the visible joint measurement.</p></div><div className="trend-grid">{ROMSeries(history).map(item=><section className="trend-card" key={item.id}><div className="trend-card-heading"><h2>{item.title}</h2><span>{item.label} · degrees</span></div><TrendChart points={item.points} empty="Retake this movement to begin its trend."/></section>)}</div></div>;
}

export function AccuracyOverTime({sessions,onBack}){
 const routinePoints=sessions.flatMap(item=>Number.isFinite(item.routineAccuracy)?[{date:item.createdAt,value:item.routineAccuracy}]:[]);
 const poseIds=[...new Set(sessions.flatMap(item=>item.poses?.map(pose=>pose.poseId)||[]))];
 return <div className="profile-page"><div className="profile-heading"><button className="text-button" onClick={onBack}>← Profile</button><p className="eyebrow">YOUR TRENDS</p><h1>Accuracy over time</h1><p>Each completed, scored routine or pose adds a dated point. Skipped and unscored poses are excluded.</p></div><section className="trend-card routine-accuracy-chart"><div className="trend-card-heading"><h2>Routine accuracy</h2><span>average · percent</span></div><TrendChart points={routinePoints} unit="%" empty="Complete a scored routine to begin this trend."/></section><h2 className="chart-group-title">Pose accuracy</h2><div className="trend-grid">{poseIds.map(poseId=>{const points=sessions.flatMap(item=>{const pose=item.poses?.find(entry=>entry.poseId===poseId);return Number.isFinite(pose?.accuracy)?[{date:item.createdAt,value:pose.accuracy}]:[];});return <section className="trend-card" key={poseId}><div className="trend-card-heading"><h2>{POSES[poseId]?.name||poseId}</h2><span>percent</span></div><TrendChart points={points} unit="%" empty="Complete this pose with a score to begin its trend."/></section>;})}</div>{!poseIds.length&&<p className="profile-empty">Complete a routine with scored poses to begin pose trends.</p>}</div>;
}
