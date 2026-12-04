import React from 'react';
import {ROM_EXERCISES} from '../rom.js';
import {ROUTINES} from '../routines.js';

const LABELS={shoulder:'Shoulder angle',elbow:'Elbow angle',hip:'Hip angle',knee:'Knee angle',hipAbduction:'Thigh spread'};
const dateLabel=value=>new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});

function TrendChart({series,unit='°',empty='More saved records are needed to show a trend.'}){
 const points=series.flatMap(item=>item.points);
 if(points.length<2)return <p className="profile-empty chart-empty">{empty}</p>;
 const width=640,height=190,pad={top:14,right:14,bottom:32,left:38};
 const values=points.map(point=>point.value),min=Math.min(...values),max=Math.max(...values),span=max-min||1;
 const times=points.map(point=>Date.parse(point.date)),first=Math.min(...times),last=Math.max(...times),timeSpan=last-first||1;
 const x=t=>pad.left+(t-first)/timeSpan*(width-pad.left-pad.right),y=v=>height-pad.bottom-(v-min)/span*(height-pad.top-pad.bottom);
 const colors=['#2b7851','#b16d42','#647cbb','#8d6aa8','#bd9f3f','#4c9290'];
 return <div className="trend-chart"><div className="trend-legend">{series.map((item,index)=><span key={item.name}><i style={{background:colors[index%colors.length]}}/>{item.name}</span>)}</div><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Progress over time, values in ${unit}`}>
  {[0,.5,1].map((fraction,index)=>{const v=max-(max-min)*fraction;const yy=pad.top+(height-pad.top-pad.bottom)*fraction;return <g key={index}><line x1={pad.left} x2={width-pad.right} y1={yy} y2={yy} className="chart-grid"/><text x={pad.left-7} y={yy+4} textAnchor="end" className="chart-axis">{Math.round(v)}{unit}</text></g>;})}
  {series.map((item,index)=>{const color=colors[index%colors.length],ordered=[...item.points].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)),coords=ordered.map(point=>`${x(Date.parse(point.date))},${y(point.value)}`).join(' ');return <g key={item.name}><polyline points={coords} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>{ordered.map((point,i)=><circle key={`${point.date}-${i}`} cx={x(Date.parse(point.date))} cy={y(point.value)} r="4" fill={color}><title>{dateLabel(point.date)}: {point.value}{unit}</title></circle>)}</g>;})}
  <text x={pad.left} y={height-7} className="chart-axis">{dateLabel(first)}</text><text x={width-pad.right} y={height-7} textAnchor="end" className="chart-axis">{dateLabel(last)}</text>
 </svg><p className="chart-range">{min===max?`${max}${unit} recorded`: `${Math.floor(min)}–${Math.ceil(max)}${unit} recorded`}</p></div>;
}

function buildROMSeries(exercise,history){
 const keys=Object.keys(exercise.keys),series=[];
 for(const side of exercise.view==='front'?['both']:['left','right'])for(const metric of keys){
  const points=history.flatMap(item=>{const values=item.measurements?.[`${exercise.id}:${side}`]?.values;const value=values?.[metric];return Number.isFinite(value)?[{date:item.createdAt,value}]:[];});
  if(points.length)series.push({name:`${side==='both'?'Both sides':side[0].toUpperCase()+side.slice(1)} · ${LABELS[metric]||metric}`,points});
 }
 return series;
}

export function Profile({user,profile,romHistory=[],sessions=[],onBack,onROM}){
 const measurements=Object.entries(profile.measurements||{}),recent=sessions.slice(0,8);
 const completedHolds=sessions.reduce((sum,s)=>sum+s.poses.filter(p=>p.status==='completed').length,0);
 const inRangeSeconds=sessions.reduce((sum,s)=>sum+s.poses.reduce((n,p)=>n+p.inRangeSeconds,0),0);
 const completedSessions=sessions.filter(s=>s.completed).length;
 return <div className="profile-page">
  <div className="profile-heading"><button className="text-button" onClick={onBack}>← Home</button><p className="eyebrow">YOUR ACCOUNT</p><h1>Your profile</h1><p>Your comfortable movement measurements and practice history.</p></div>
  <section className="profile-account"><div className="profile-avatar" aria-hidden="true">{user.name?.trim()?.[0]?.toUpperCase()||'Y'}</div><div><p className="eyebrow">PROFILE DETAILS</p><h2>{user.name}</h2><p>{user.email}</p></div><button className="secondary" onClick={onROM}>Update ROM assessment</button></section>
  <section className="profile-stats" aria-label="Practice summary">
   <article><strong>{sessions.length}</strong><span>Sessions on record</span></article>
   <article><strong>{completedSessions}</strong><span>Finished sessions</span></article>
   <article><strong>{completedHolds}</strong><span>Completed holds</span></article>
   <article><strong>{Math.round(inRangeSeconds/60)} min</strong><span>Visible alignment in range</span></article>
  </section>
  <section className="profile-section">
   <div className="profile-section-heading"><div><p className="eyebrow">CURRENT ASSESSMENT</p><h2>Comfortable reach</h2><p>The saved profile routines use. Measurements expire after 30 days.</p></div><button className="primary" onClick={onROM}>{measurements.length?'Retake assessment':'Start assessment'}</button></div>
   {measurements.length?<div className="profile-measurements">{measurements.map(([key,item])=>{const [id,side]=key.split(':');return <article key={key}><h3>{ROM_EXERCISES[id]?.title||id} <span>· {side}</span></h3><small>Measured {dateLabel(item.measuredAt)}</small><div>{Object.entries(item.values).map(([metric,value])=><p key={metric}><span>{LABELS[metric]||metric}</span><strong>{value}°</strong></p>)}</div></article>;})}</div>:<p className="profile-empty">No ROM measurements are saved yet. Take the shared assessment to record your comfortable reach.</p>}
   <p className="profile-note">These visible 2D measurements describe the positions captured during assessment. They are not a clinical range-of-motion exam or safety clearance.</p>
  </section>
  <section className="profile-section">
   <div className="profile-section-heading"><div><p className="eyebrow">ASSESSMENT HISTORY</p><h2>Changes over time</h2><p>Compare repeated measurements of comfortable reach.</p></div><span className="profile-count">{romHistory.length} / 20 saved</span></div>
   {romHistory.length?<div className="profile-history">{romHistory.slice(0,10).map(item=><article key={item.id}><strong>{dateLabel(item.createdAt)}</strong><span>{Object.keys(item.measurements||{}).length} movement/side records</span></article>)}</div>:<p className="profile-empty">A snapshot will appear after your next assessment. Older profiles are not backfilled.</p>}
  </section>
  <section className="profile-section progress-section">
   <div className="profile-section-heading"><div><p className="eyebrow">YOUR TRENDS</p><h2>Progress over time</h2><p>Each chart uses saved records from your account. ROM angles describe visible 2D positions, not clinical range of motion.</p></div></div>
   <h3 className="chart-group-title">Comfortable reach (ROM)</h3>
   <div className="trend-grid rom-trends">{Object.entries(ROM_EXERCISES).map(([id,exercise])=><article className="trend-card" key={id}><div className="trend-card-heading"><h4>{exercise.title}</h4><span>degrees</span></div><TrendChart series={buildROMSeries({id,...exercise},romHistory)}/></article>)}</div>
   <h3 className="chart-group-title routine-chart-title">Routine practice</h3>
   <div className="trend-grid routine-trends">{ROUTINES.map(routine=>{const sessionsForRoutine=sessions.filter(item=>item.routineId===routine.id),alignment=sessionsForRoutine.map(item=>{const tracked=item.poses.reduce((n,p)=>n+(Number(p.trackedSeconds)||0),0),inRange=item.poses.reduce((n,p)=>n+(Number(p.inRangeSeconds)||0),0);return {date:item.createdAt,value:tracked?Math.round(inRange/tracked*100):0};}),accuracy=sessionsForRoutine.flatMap(item=>Number.isFinite(item.routineAccuracy)?[{date:item.createdAt,value:Math.round(item.routineAccuracy)}]:[]);return <article className="trend-card" key={routine.id}><div className="trend-card-heading"><h4>{routine.label}</h4><span>accuracy and alignment (%)</span></div><TrendChart unit="%" series={[{name:'Accuracy',points:accuracy},{name:'In range',points:alignment}]} empty="Complete two scored sessions in this routine to start its trend."/></article>;})}</div>
   <p className="profile-note">Accuracy compares reliable visible joint-angle samples with system ideal angles. Alignment shows the share of tracked time marked in range. Both are practice indicators, not measures of health or pose quality.</p>
  </section>
  <section className="profile-section">
   <div className="profile-section-heading"><div><p className="eyebrow">PRACTICE JOURNAL</p><h2>Recent sessions</h2><p>Up to 50 sessions are available in your account history.</p></div></div>
   {recent.length?<div className="profile-sessions">{recent.map(item=><article key={item.id}><div><strong>{ROUTINES.find(r=>r.id===item.routineId)?.label||item.routineId}</strong><small>{dateLabel(item.createdAt)} · {item.completed?'Finished':'Ended early'}</small></div><span>{Number.isFinite(item.routineAccuracy)?`${Math.round(item.routineAccuracy)}% accuracy · `:''}{item.poses.filter(p=>p.status==='completed').length} holds · {Math.round(item.poses.reduce((n,p)=>n+p.inRangeSeconds,0))}s in range</span></article>)}</div>:<p className="profile-empty">Your saved practice sessions will appear here.</p>}
  </section>
 </div>;
}
