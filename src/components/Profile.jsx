import React from 'react';
import {ROM_EXERCISES} from '../rom.js';

const LABELS={shoulder:'Shoulder angle',elbow:'Elbow angle',hip:'Hip angle',knee:'Knee angle',hipAbduction:'Thigh spread'};
const dateLabel=value=>new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});

export function Profile({user,profile,onBack,onROM,onROMImprovements,onAccuracyOverTime}){
 const measurements=Object.entries(profile.measurements||{});
 return <div className="profile-page">
  <div className="profile-heading"><button className="text-button" onClick={onBack}>← Home</button><p className="eyebrow">YOUR ACCOUNT</p><h1>Your profile</h1><p>Your comfortable movement measurements.</p></div>
  <section className="profile-account"><div className="profile-avatar" aria-hidden="true">{user.name?.trim()?.[0]?.toUpperCase()||'Y'}</div><div><p className="eyebrow">PROFILE DETAILS</p><h2>{user.name}</h2><p>{user.email}</p></div><button className="secondary" onClick={onROM}>Update ROM assessment</button></section>
  <section className="profile-section">
   <div className="profile-section-heading"><div><p className="eyebrow">CURRENT ASSESSMENT</p><h2>Comfortable reach</h2><p>The saved profile routines use. Measurements expire after 30 days.</p></div><button className="primary" onClick={onROM}>{measurements.length?'Retake assessment':'Start assessment'}</button></div>
   {measurements.length?<div className="profile-measurements">{measurements.map(([key,item])=>{const [id,side]=key.split(':');return <article key={key}><h3>{ROM_EXERCISES[id]?.title||id} <span>· {side}</span></h3><small>Measured {dateLabel(item.measuredAt)}</small><div>{Object.entries(item.values).map(([metric,value])=><p key={metric}><span>{LABELS[metric]||metric}</span><strong>{value}°</strong></p>)}</div></article>;})}</div>:<p className="profile-empty">No ROM measurements are saved yet. Take the shared assessment to record your comfortable reach.</p>}
   <p className="profile-note">These visible 2D measurements describe the positions captured during assessment. They are not a clinical range-of-motion exam or safety clearance.</p>
  </section>
  <section className="profile-navigation" aria-label="Progress views">
   <button onClick={onROMImprovements}><span><strong>ROM improvements</strong><small>See each joint measurement over time</small></span><b aria-hidden="true">→</b></button>
   <button onClick={onAccuracyOverTime}><span><strong>Accuracy over time</strong><small>See routine and pose accuracy trends</small></span><b aria-hidden="true">→</b></button>
  </section>
 </div>;
}
