import React from 'react';

export function ProgressRing({progress=0,value,label}){
 const radius=46,circumference=2*Math.PI*radius,amount=Math.max(0,Math.min(1,progress));
 return <div className="progress-ring" role="img" aria-label={`${label}: ${value}`}>
  <svg viewBox="0 0 112 112" aria-hidden="true">
   <circle className="progress-ring-track" cx="56" cy="56" r={radius}/>
   <circle className="progress-ring-value" cx="56" cy="56" r={radius} strokeDasharray={circumference} strokeDashoffset={circumference*(1-amount)}/>
  </svg>
  <div className="progress-ring-copy"><strong>{value}</strong><span>{label}</span></div>
 </div>;
}
