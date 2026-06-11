import { useState, useMemo } from "react";
import { SONGS, GENRES } from "./data/songs.js";

// ─── CUSTOMISE TON PORTFOLIO ICI ──────────────
const PORTFOLIO = {
  name: "Christophe Saurel",
  tagline: "Musicien · Producteur · Développeur",
  description: "Projet personnel : un outil d'analyse musicale que j'ai conçu pour accélérer l'apprentissage de nouveaux morceaux — BPM, tonalité, accords, batterie et MIDI en un seul endroit.",
  githubUrl: "https://github.com/chhsaurel-sudo",
};
// ──────────────────────────────────────────────

const KEY_COLORS = {
  "C":"#e8f4f8","C#":"#d4e6f1","Db":"#d4e6f1","D":"#e8f0f8","D#":"#dce8f4","Eb":"#dce8f4",
  "E":"#e8f8f0","F":"#f8f4e8","F#":"#f4ece4","Gb":"#f4ece4","G":"#f0e8f8","G#":"#ece4f4",
  "Ab":"#ece4f4","A":"#f8e8e8","A#":"#f4e4e4","Bb":"#f4e4e4","B":"#e8f8e8",
  "Am":"#f8e8e8","Bm":"#e8f8e8","Cm":"#e8f4f8","Dm":"#e8f0f8","Em":"#e8f8f0",
  "Fm":"#f8f4e8","Gm":"#f0e8f8","F#m":"#f4ece4",
};

const GENRE_COLORS = {
  "Pop":{bg:"#fde68a",text:"#92400e"},
  "Rock":{bg:"#fca5a5",text:"#7f1d1d"},
  "Rock Alt":{bg:"#f9a8d4",text:"#831843"},
  "Indie":{bg:"#a7f3d0",text:"#064e3b"},
  "Rap":{bg:"#c4b5fd",text:"#4c1d95"},
  "Hip-Hop":{bg:"#c4b5fd",text:"#4c1d95"},
  "R&B":{bg:"#fbcfe8",text:"#9d174d"},
  "Electronic":{bg:"#bae6fd",text:"#0c4a6e"},
  "Soul":{bg:"#fed7aa",text:"#7c2d12"},
};

const CHORD_COLORS = ["#6366f1","#a855f7","#06b6d4","#10b981","#f59e0b","#ef4444","#ec4899","#8b5cf6"];
const BEAT_LABELS = ["1","1.e","1.+","1.a","2","2.e","2.+","2.a","3","3.e","3.+","3.a","4","4.e","4.+","4.a"];
const DOWNBEATS = [0,4,8,12];
const DEFAULT_DRUMS = {
  kick:[1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0],
  snare:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
  hhc:[1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0],
  hho:[0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0],
  crash:[1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
};
const DRUM_ROWS = [
  {name:"Kick",icon:"🥁",key:"kick",color:"#ef4444",light:"#fee2e2"},
  {name:"Snare",icon:"🪘",key:"snare",color:"#f97316",light:"#ffedd5"},
  {name:"Hi-Hat fermé",icon:"🎩",key:"hhc",color:"#eab308",light:"#fef9c3"},
  {name:"Hi-Hat ouvert",icon:"🎵",key:"hho",color:"#22c55e",light:"#dcfce7"},
  {name:"Crash",icon:"💥",key:"crash",color:"#6366f1",light:"#eef2ff"},
];
const NOTE_PLACEMENTS = [
  {sub:0,dur:4,label:"♩"},{sub:4,dur:2,label:"♪"},{sub:6,dur:2,label:"♪"},
  {sub:8,dur:4,label:"♩"},{sub:12,dur:2,label:"♪"},{sub:14,dur:2,label:"♪"},
];

// ─── SMALL COMPONENTS ──────────────────────────
function Badge({ genre }) {
  const c = GENRE_COLORS[genre] || {bg:"#e2e8f0",text:"#1e293b"};
  return (
    <span style={{background:c.bg,color:c.text,borderRadius:20,padding:"2px 12px",fontSize:12,fontWeight:600,whiteSpace:"nowrap"}}>
      {genre}
    </span>
  );
}

function Section({ title, children }) {
  return (
    <div style={{marginBottom:24}}>
      <div style={{fontSize:11,fontWeight:700,letterSpacing:1.2,color:"#64748b",textTransform:"uppercase",marginBottom:10}}>
        {title}
      </div>
      {children}
    </div>
  );
}

function LinkButton({ href, label, icon, color }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
       style={{display:"inline-flex",alignItems:"center",gap:6,background:color,color:"#fff",borderRadius:8,
               padding:"8px 14px",fontSize:13,fontWeight:600,textDecoration:"none",marginRight:8,marginBottom:8}}>
      {icon} {label}
    </a>
  );
}

function ChordPill({ chord, isActive, onClick }) {
  return (
    <div onClick={onClick}
         style={{display:"inline-flex",flexDirection:"column",alignItems:"center",
                 background:isActive?"#6366f1":"#f1f5f9",color:isActive?"#fff":"#1e293b",
                 borderRadius:10,padding:"8px 18px",margin:4,minWidth:52,cursor:"pointer",
                 boxShadow:isActive?"0 2px 8px #6366f140":"none",userSelect:"none",transition:"all .15s"}}>
      <span style={{fontSize:18,fontWeight:700}}>{chord.name}</span>
      <span style={{fontSize:10,opacity:.7,marginTop:2}}>{chord.role}</span>
    </div>
  );
}

// ─── STRUCTURE SECTION ─────────────────────────
function StructureSection({ song }) {
  const [open, setOpen] = useState(null);
  const DESCS = {
    "Intro":"Pose l'ambiance. Écoute les textures avant d'entrer dans le vif.",
    "Verse":"Progression complète. Mélodie vocale posée, jeu léger et spacieux.",
    "Verse 1":"Progression complète. Mélodie introductive, repère le motif rythmique.",
    "Verse 2":"Même progression que le Verse 1, énergie légèrement montante.",
    "Pré-chorus":"Tension vers le refrain. Joue plus fort sur les 2 derniers accords.",
    "Pre-Chorus":"Tension vers le refrain. Densifie le son.",
    "Chorus":"Tout joue fort. Mélodie principale. Soigne les transitions entre accords.",
    "Refrain":"Tout joue fort. Mélodie principale. Soigne les transitions entre accords.",
    "Bridge":"Rupture harmonique. Contraste maximal avant le dernier refrain.",
    "Outro":"Descend en énergie. Fade-out sur l'accord principal.",
    "Hook":"Phrase mélodique répétée. Mémorise-la en priorité.",
    "Guitar Solo":"Solo instrumental. Écoute la gamme utilisée par rapport à la tonalité.",
    "Break / Transition":"Moment de rupture. Changement de texture ou de BPM.",
  };
  const chords = song.chords || [];

  function getMesures(bars) {
    return Array.from({length:bars}, (_,i) => ({
      bar:i+1,
      chord:chords[i%chords.length]?.name||"?",
      role:(chords[i%chords.length]?.role||"").split(" ")[0],
    }));
  }

  return (
    <div style={{display:"flex",flexDirection:"column",gap:6}}>
      {song.structure.map((s,i) => {
        const isOpen = open === i;
        return (
          <div key={i} style={{borderRadius:10,border:"1px solid #e2e8f0",overflow:"hidden"}}>
            <div onClick={()=>setOpen(isOpen?null:i)}
                 style={{display:"flex",alignItems:"center",justifyContent:"space-between",
                         padding:"10px 14px",cursor:"pointer",background:isOpen?"#eef2ff":"#f8fafc"}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <span style={{background:isOpen?"#6366f1":"#e2e8f0",color:isOpen?"#fff":"#64748b",
                               borderRadius:6,fontSize:11,fontWeight:700,padding:"2px 8px"}}>
                  {i+1}
                </span>
                <strong style={{fontSize:14,color:isOpen?"#4338ca":"#1e293b"}}>{s.name}</strong>
                <span style={{fontSize:12,color:"#94a3b8"}}>{s.bars} mesures</span>
              </div>
              <span style={{fontSize:12,color:"#94a3b8",display:"inline-block",
                            transform:isOpen?"rotate(180deg)":"none",transition:"transform .2s"}}>▾</span>
            </div>
            {isOpen && (
              <div style={{padding:"12px 14px",background:"#fff",borderTop:"1px solid #e2e8f0"}}>
                <p style={{fontSize:13,color:"#334155",lineHeight:1.6,margin:"0 0 12px"}}>
                  {DESCS[s.name]||`Section de ${s.bars} mesures. Joue ${song.chordNames}.`}
                </p>
                <div style={{overflowX:"auto"}}>
                  <div style={{display:"flex",gap:6,minWidth:"max-content"}}>
                    {getMesures(s.bars).map((m,j) => (
                      <div key={j} style={{background:"#f1f5f9",borderRadius:8,padding:"6px 12px",
                                           textAlign:"center",minWidth:52,flexShrink:0}}>
                        <div style={{fontSize:10,color:"#94a3b8",marginBottom:2}}>M{m.bar}</div>
                        <div style={{fontSize:16,fontWeight:700,color:"#4338ca"}}>{m.chord}</div>
                        <div style={{fontSize:9,color:"#94a3b8"}}>{m.role}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── RHYTHM GRID ───────────────────────────────
function RhythmGrid({ song }) {
  const chords = song.chords || [];
  return (
    <div style={{overflowX:"auto"}}>
      <div style={{fontSize:12,color:"#64748b",marginBottom:8}}>1 mesure · subdivision en double-croches</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(16,1fr)",gap:3,minWidth:480,marginBottom:8}}>
        {BEAT_LABELS.map((l,i) => {
          const isDown = DOWNBEATS.includes(i);
          const isUp = l.includes("+");
          const ci = DOWNBEATS.indexOf(i);
          const chord = ci >= 0 ? chords[ci % chords.length]?.name : null;
          return (
            <div key={i} style={{borderRadius:6,padding:"6px 2px",textAlign:"center",
                                  background:isDown?"#6366f1":isUp?"#e0e7ff":"#f1f5f9",
                                  color:isDown?"#fff":"#475569",
                                  border:chord?"2px solid #a855f7":"1px solid transparent"}}>
              <div style={{fontSize:10,fontWeight:isDown?700:400}}>{l}</div>
              {chord && (
                <div style={{fontSize:9,color:isDown?"#c4b5fd":"#7c3aed",fontWeight:700,marginTop:2}}>
                  {chord}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── DRUM GRID ─────────────────────────────────
function DrumGrid({ song }) {
  const pattern = song.drumPattern || DEFAULT_DRUMS;
  return (
    <div style={{overflowX:"auto"}}>
      <div style={{fontSize:12,color:"#64748b",marginBottom:8}}>Pattern type · 1 mesure · {song.genre}</div>
      <div style={{display:"grid",gridTemplateColumns:"110px repeat(16,1fr)",gap:3,minWidth:560,marginBottom:4}}>
        <div/>
        {BEAT_LABELS.map((l,i) => (
          <div key={i} style={{fontSize:9,textAlign:"center",
                               color:DOWNBEATS.includes(i)?"#6366f1":"#94a3b8",
                               fontWeight:DOWNBEATS.includes(i)?700:400}}>
            {l}
          </div>
        ))}
      </div>
      {DRUM_ROWS.map(row => (
        <div key={row.key} style={{display:"grid",gridTemplateColumns:"110px repeat(16,1fr)",
                                   gap:3,minWidth:560,marginBottom:3}}>
          <div style={{fontSize:11,color:"#334155",fontWeight:500,display:"flex",alignItems:"center",gap:4}}>
            <span>{row.icon}</span><span>{row.name}</span>
          </div>
          {(pattern[row.key]||DEFAULT_DRUMS[row.key]).map((on,i) => (
            <div key={i}
                 style={{height:26,borderRadius:4,
                         background:on?row.color:row.light,
                         border:"1px solid "+(on?row.color:"#e2e8f0"),
                         display:"flex",alignItems:"center",justifyContent:"center",
                         opacity:DOWNBEATS.includes(i)?1:on?0.9:0.4}}>
              {on ? <span style={{fontSize:8,color:"#fff",fontWeight:700}}>●</span> : null}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// ─── MELODY GRID ───────────────────────────────
function MelodyGrid({ song }) {
  const chords = song.chords || [];
  const numBars = chords.length <= 2 ? 4 : 8;
  const totalCells = numBars * 16;
  const colTemplate = `80px repeat(${totalCells},1fr)`;
  const minW = totalCells * 22 + 90;

  const cells = [];
  for (let bar = 0; bar < numBars; bar++) {
    const ci = bar % chords.length;
    const chord = chords[ci];
    const color = CHORD_COLORS[ci % CHORD_COLORS.length];
    const notes = (chord?.notes||"").split("–").map(n=>n.trim()).filter(Boolean);
    const noteMap = new Array(16).fill(null);
    NOTE_PLACEMENTS.forEach((nd,ni) => {
      const note = notes[ni % notes.length] || "?";
      noteMap[nd.sub] = {note,dur:nd.dur,label:nd.label,isStart:true,color};
      for (let d=1;d<nd.dur;d++) {
        if (nd.sub+d<16) noteMap[nd.sub+d] = {note,dur:nd.dur,label:"",isStart:false,color};
      }
    });
    for (let sub=0;sub<16;sub++) {
      cells.push({bar,sub,chordName:chord?.name||"?",ci,color,...(noteMap[sub]||{note:null,isStart:false,isEmpty:true})});
    }
  }

  return (
    <div style={{overflowX:"auto"}}>
      <div style={{fontSize:12,color:"#64748b",marginBottom:8}}>
        {numBars} mesures · notes par accord alignées sur le pattern rythmique
      </div>
      <div style={{display:"grid",gridTemplateColumns:colTemplate,gap:2,minWidth:minW,marginBottom:2}}>
        <div/>
        {cells.map((c,i) => (
          <div key={i} style={{fontSize:8,textAlign:"center",
                               color:c.sub===0?"#6366f1":DOWNBEATS.includes(c.sub)?"#94a3b8":"#e2e8f0",
                               fontWeight:c.sub===0?700:400,
                               borderLeft:c.sub===0?"2px solid #6366f130":"none"}}>
            {c.sub===0?"M"+(c.bar+1):DOWNBEATS.includes(c.sub)?(c.sub/4+1):""}
          </div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:colTemplate,gap:2,minWidth:minW,marginBottom:2}}>
        <div style={{fontSize:11,color:"#64748b",display:"flex",alignItems:"center"}}>Accord</div>
        {cells.map((c,i) => (
          <div key={i}
               style={{height:20,borderRadius:3,fontSize:9,fontWeight:700,
                       background:c.sub===0?c.color:"transparent",color:"#fff",
                       display:"flex",alignItems:"center",justifyContent:"center",
                       borderLeft:c.sub!==0&&DOWNBEATS.includes(c.sub)?"1px dashed #e2e8f0":"none"}}>
            {c.sub===0?c.chordName:""}
          </div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:colTemplate,gap:2,minWidth:minW,marginBottom:2}}>
        <div style={{fontSize:11,color:"#64748b",display:"flex",alignItems:"center"}}>Mélodie</div>
        {cells.map((c,i) => (
          <div key={i}
               style={{height:32,borderRadius:4,fontSize:9,fontWeight:700,
                       background:c.note?(c.isStart?c.color:c.color+"55"):"#f8fafc",
                       color:c.note?"#fff":"transparent",
                       display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:1,
                       border:c.note?"none":"1px solid #f1f5f9",
                       borderLeft:c.sub===0?"2px solid #6366f120":"none"}}>
            {c.isStart && c.note ? (
              <><span style={{fontSize:10}}>{c.note}</span><span style={{fontSize:8,opacity:.8}}>{c.label}</span></>
            ) : null}
          </div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:colTemplate,gap:2,minWidth:minW,marginBottom:8}}>
        <div style={{fontSize:11,color:"#64748b",display:"flex",alignItems:"center"}}>Durée</div>
        {cells.map((c,i) => (
          <div key={i}
               style={{height:16,fontSize:8,textAlign:"center",color:"#94a3b8",
                       borderBottom:c.note?"2px solid "+c.color:"1px solid #f1f5f9"}}>
            {c.isStart && c.note ? c.label : ""}
          </div>
        ))}
      </div>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:4}}>
        {chords.slice(0,4).map((ch,i) => (
          <div key={i} style={{display:"flex",alignItems:"center",gap:5,fontSize:11,color:"#64748b"}}>
            <div style={{width:12,height:12,borderRadius:3,background:CHORD_COLORS[i%CHORD_COLORS.length]}}/>
            {ch.name} — {ch.notes}
          </div>
        ))}
        <div style={{fontSize:11,color:"#94a3b8",marginLeft:8}}>♩ noire · ♪ croche</div>
      </div>
    </div>
  );
}

// ─── SONG CARD ─────────────────────────────────
function SongCard({ song, onBack }) {
  const [activeChord, setActiveChord] = useState(null);
  const keyBg = KEY_COLORS[song.key] || "#f8fafc";

  return (
    <div style={{maxWidth:720,margin:"0 auto"}}>
      <button onClick={onBack}
              style={{display:"flex",alignItems:"center",gap:6,background:"none",
                      border:"1px solid #e2e8f0",borderRadius:8,padding:"6px 14px",
                      fontSize:13,color:"#475569",cursor:"pointer",fontWeight:500,marginBottom:16}}>
        ← Retour aux morceaux
      </button>

      <div style={{background:"linear-gradient(135deg,#1e1b4b,#312e81)",borderRadius:"16px 16px 0 0",
                   padding:"28px 28px 20px",color:"#fff"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:8}}>
          <div>
            <div style={{fontSize:22,fontWeight:700,lineHeight:1.2}}>{song.title}</div>
            <div style={{fontSize:16,opacity:.75,marginTop:4}}>{song.artist}</div>
          </div>
          <Badge genre={song.genre}/>
        </div>
        <div style={{display:"flex",gap:20,marginTop:16,flexWrap:"wrap"}}>
          <div style={{textAlign:"center"}}>
            <div style={{fontSize:28,fontWeight:800}}>{song.bpm}</div>
            <div style={{fontSize:11,opacity:.6}}>BPM</div>
          </div>
          <div style={{textAlign:"center"}}>
            <div style={{fontSize:28,fontWeight:800,color:"#a5b4fc"}}>{song.key}</div>
            <div style={{fontSize:11,opacity:.6}}>KEY</div>
          </div>
          <div style={{textAlign:"center"}}>
            <div style={{fontSize:28,fontWeight:800}}>{song.timeSignature}</div>
            <div style={{fontSize:11,opacity:.6}}>TIME</div>
          </div>
          <div style={{textAlign:"center"}}>
            <div style={{fontSize:18,fontWeight:700,color:"#86efac",marginTop:4}}>{song.difficulty}</div>
            <div style={{fontSize:11,opacity:.6}}>LEVEL</div>
          </div>
        </div>
      </div>

      <div style={{background:"#fff",borderRadius:"0 0 16px 16px",padding:24,
                   border:"1px solid #e2e8f0",borderTop:"none"}}>

        <Section title="Progression d'accords">
          <div style={{background:keyBg,borderRadius:10,padding:14,marginBottom:10}}>
            <div style={{fontSize:13,color:"#475569",marginBottom:6}}>
              <strong>Chiffrage :</strong> {song.numeralProgression}
            </div>
            <div style={{fontSize:13,color:"#475569"}}>
              <strong>Accords :</strong> {song.chordNames}
            </div>
          </div>
          <div style={{display:"flex",flexWrap:"wrap"}}>
            {song.chords.map((c,i) => (
              <ChordPill key={i} chord={c} isActive={activeChord===i}
                         onClick={()=>setActiveChord(activeChord===i?null:i)}/>
            ))}
          </div>
          {activeChord !== null && (
            <div style={{background:"#eef2ff",borderRadius:10,padding:14,marginTop:10,borderLeft:"3px solid #6366f1"}}>
              <div style={{fontWeight:700,color:"#4338ca",marginBottom:4}}>
                {song.chords[activeChord].name} — {song.chords[activeChord].role}
              </div>
              <div style={{fontSize:13,color:"#334155"}}>{song.chords[activeChord].notes}</div>
              <div style={{fontSize:12,color:"#64748b",marginTop:4}}>{song.chords[activeChord].tip}</div>
            </div>
          )}
        </Section>

        <Section title="Structure du morceau"><StructureSection song={song}/></Section>
        <Section title="Grille rythmique"><RhythmGrid song={song}/></Section>
        <Section title="Pattern de batterie"><DrumGrid song={song}/></Section>
        <Section title="Pattern mélodique"><MelodyGrid song={song}/></Section>

        <Section title="Détails techniques">
          <div style={{background:"#f8fafc",borderRadius:10,padding:14}}>
            {[
              ["Tonalité complète", song.keyFull],
              ["Mode / gamme", song.scale],
              ["Tempo feel", song.tempoFeel],
              ["Instruments clés", song.instruments],
              song.tuning && ["Accordage", song.tuning],
            ].filter(Boolean).map(([label,value],i) => (
              <div key={i} style={{display:"flex",gap:8,marginBottom:6,alignItems:"baseline"}}>
                <span style={{fontSize:13,color:"#64748b",minWidth:140}}>{label}</span>
                <span style={{fontSize:14,fontWeight:600,color:"#1e293b"}}>{value}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Comment la reproduire">
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {song.tips.map((tip,i) => (
              <div key={i} style={{display:"flex",gap:10,background:"#f0fdf4",borderRadius:8,
                                   padding:"10px 14px",borderLeft:"3px solid #22c55e"}}>
                <span style={{fontSize:15,minWidth:20,fontWeight:700,color:"#166534"}}>{i+1}.</span>
                <span style={{fontSize:13,color:"#166534",lineHeight:1.5}}>{tip}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Liens utiles">
          <div style={{display:"flex",flexWrap:"wrap"}}>
            {song.youtubeUrl && <LinkButton href={song.youtubeUrl} label="YouTube" icon="▶" color="#ff0000"/>}
            {song.tutorialUrl && <LinkButton href={song.tutorialUrl} label="Tuto" icon="🎸" color="#6366f1"/>}
            {song.chordsUrl && <LinkButton href={song.chordsUrl} label="Tabs / Accords" icon="🎵" color="#0f172a"/>}
            {song.midiUrl && <LinkButton href={song.midiUrl} label="MIDI" icon="🎹" color="#0891b2"/>}
          </div>
          {song.midiNote && (
            <div style={{background:"#f0f9ff",borderRadius:8,padding:"10px 14px",
                         borderLeft:"3px solid #0891b2",marginTop:4}}>
              <div style={{fontSize:12,fontWeight:700,color:"#0c4a6e",marginBottom:2}}>🎹 MIDI & FL Studio</div>
              <div style={{fontSize:12,color:"#075985",lineHeight:1.5}}>{song.midiNote}</div>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}

// ─── MINI CARD (pour le browse) ────────────────
function MiniCard({ song, onClick }) {
  const gc = GENRE_COLORS[song.genre] || {bg:"#e2e8f0",text:"#1e293b"};
  return (
    <div onClick={onClick}
         style={{background:"#fff",borderRadius:14,border:"1px solid #e2e8f0",padding:18,
                 cursor:"pointer",transition:"all .15s",boxShadow:"0 1px 3px #0000000a"}}
         onMouseEnter={e=>{e.currentTarget.style.boxShadow="0 4px 16px #6366f120";e.currentTarget.style.borderColor="#a5b4fc";}}
         onMouseLeave={e=>{e.currentTarget.style.boxShadow="0 1px 3px #0000000a";e.currentTarget.style.borderColor="#e2e8f0";}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
        <span style={{background:gc.bg,color:gc.text,borderRadius:20,padding:"2px 10px",fontSize:11,fontWeight:600}}>
          {song.genre}
        </span>
        <span style={{fontSize:12,color:"#94a3b8"}}>{song.difficulty.replace(/⭐/g,"★").replace(" ","")}</span>
      </div>
      <div style={{fontSize:16,fontWeight:700,color:"#1e293b",marginBottom:2,lineHeight:1.3}}>{song.title}</div>
      <div style={{fontSize:13,color:"#64748b",marginBottom:12}}>{song.artist}</div>
      <div style={{display:"flex",gap:12}}>
        <div style={{textAlign:"center"}}>
          <div style={{fontSize:18,fontWeight:800,color:"#4338ca"}}>{song.bpm}</div>
          <div style={{fontSize:10,color:"#94a3b8"}}>BPM</div>
        </div>
        <div style={{textAlign:"center"}}>
          <div style={{fontSize:18,fontWeight:800,color:"#7c3aed"}}>{song.key}</div>
          <div style={{fontSize:10,color:"#94a3b8"}}>KEY</div>
        </div>
        <div style={{flex:1,textAlign:"right",alignSelf:"flex-end"}}>
          <span style={{fontSize:12,color:"#6366f1",fontWeight:600}}>Voir l'analyse →</span>
        </div>
      </div>
    </div>
  );
}

// ─── BROWSE VIEW ───────────────────────────────
function Browse({ onSelect, onHome }) {
  const [query, setQuery] = useState("");
  const [activeGenre, setActiveGenre] = useState("Tous");

  const filtered = useMemo(() => {
    return SONGS.filter(s => {
      const matchGenre = activeGenre === "Tous" || s.genre === activeGenre;
      const q = query.toLowerCase();
      const matchQ = !q || s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q);
      return matchGenre && matchQ;
    });
  }, [query, activeGenre]);

  return (
    <div style={{maxWidth:1000,margin:"0 auto",padding:"0 0 40px"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:12}}>
        <button onClick={onHome}
                style={{display:"flex",alignItems:"center",gap:6,background:"none",border:"1px solid #e2e8f0",
                        borderRadius:8,padding:"6px 14px",fontSize:13,color:"#475569",cursor:"pointer",fontWeight:500}}>
          ← Accueil
        </button>
        <div style={{fontSize:13,color:"#64748b"}}>
          {filtered.length} morceau{filtered.length>1?"x":""} disponible{filtered.length>1?"s":""}
        </div>
      </div>

      <div style={{background:"#f8fafc",borderRadius:12,padding:12,border:"1px solid #e2e8f0",marginBottom:16}}>
        <input value={query}
               onChange={e=>setQuery(e.target.value)}
               placeholder="Rechercher un titre ou un artiste…"
               style={{width:"100%",border:"none",background:"transparent",fontSize:14,
                       outline:"none",color:"#1e293b",padding:"4px 0"}}/>
      </div>

      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:24}}>
        {GENRES.map(g => (
          <button key={g} onClick={()=>setActiveGenre(g)}
                  style={{borderRadius:20,padding:"5px 14px",fontSize:12,fontWeight:600,
                          border:"1px solid "+(activeGenre===g?"#6366f1":"#e2e8f0"),
                          background:activeGenre===g?"#6366f1":"#fff",
                          color:activeGenre===g?"#fff":"#475569",cursor:"pointer",transition:"all .15s"}}>
            {g}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{textAlign:"center",padding:"60px 20px",color:"#94a3b8"}}>
          <div style={{fontSize:40,marginBottom:12}}>🎵</div>
          <div style={{fontSize:16}}>Aucun morceau ne correspond à ta recherche.</div>
        </div>
      ) : (
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16}}>
          {filtered.map(s => (
            <MiniCard key={s.id} song={s} onClick={()=>onSelect(s)}/>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── LANDING ───────────────────────────────────
function Landing({ onBrowse }) {
  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",
                 background:"linear-gradient(160deg,#0f0c29,#1e1b4b,#0f0c29)"}}>
      <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",
                   justifyContent:"center",padding:"40px 24px",textAlign:"center"}}>

        <div style={{marginBottom:8}}>
          <div style={{fontSize:12,fontWeight:800,letterSpacing:3,color:"#a5b4fc",
                       textTransform:"uppercase",marginBottom:16}}>
            Portfolio — {PORTFOLIO.name}
          </div>
          <div style={{width:72,height:72,borderRadius:20,
                       background:"linear-gradient(135deg,#6366f1,#a855f7)",
                       display:"flex",alignItems:"center",justifyContent:"center",
                       fontSize:36,margin:"0 auto 24px",boxShadow:"0 8px 32px #6366f160"}}>
            🎸
          </div>
        </div>

        <h1 style={{fontSize:"clamp(28px,5vw,42px)",fontWeight:900,color:"#fff",
                    margin:"0 0 16px",lineHeight:1.15,maxWidth:600}}>
          Apprends n'importe quelle chanson en <span style={{color:"#a5b4fc"}}>l'analysant</span>
        </h1>

        <p style={{fontSize:15,color:"#94a3b8",maxWidth:480,lineHeight:1.8,margin:"0 0 12px"}}>
          {PORTFOLIO.description}
        </p>

        <p style={{fontSize:14,color:"#64748b",maxWidth:480,lineHeight:1.7,margin:"0 0 36px"}}>
          Chaque morceau inclut son <strong style={{color:"#c4b5fd"}}>BPM</strong>,
          sa <strong style={{color:"#c4b5fd"}}>tonalité</strong>,
          la <strong style={{color:"#c4b5fd"}}>progression d'accords note par note</strong>,
          un <strong style={{color:"#c4b5fd"}}>pattern de batterie</strong>
          et les <strong style={{color:"#67e8f9"}}>liens MIDI</strong> pour FL Studio.
        </p>

        <div style={{display:"flex",gap:10,flexWrap:"wrap",justifyContent:"center",marginBottom:40}}>
          {[`🎯 ${SONGS.length} morceaux analysés`,"🥁 Pattern de batterie","🎵 Grille mélodique",
            "📐 Structure mesure/mesure","🎹 Liens MIDI FL Studio","🔍 Filtre par genre"].map((f,i) => (
            <div key={i} style={{background:"#ffffff0e",border:"1px solid #ffffff15",borderRadius:10,
                                  padding:"9px 14px",color:"#cbd5e1",fontSize:12}}>
              {f}
            </div>
          ))}
        </div>

        <button onClick={onBrowse}
                style={{background:"linear-gradient(135deg,#6366f1,#a855f7)",color:"#fff",border:"none",
                        borderRadius:14,padding:"16px 40px",fontSize:16,fontWeight:700,cursor:"pointer",
                        boxShadow:"0 8px 24px #6366f150",transition:"transform .15s"}}
                onMouseEnter={e=>e.currentTarget.style.transform="scale(1.04)"}
                onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}>
          Voir les {SONGS.length} morceaux →
        </button>
      </div>

      <div style={{borderTop:"1px solid #ffffff10",padding:"16px 24px",
                   display:"flex",justifyContent:"center",gap:24,flexWrap:"wrap"}}>
        {PORTFOLIO.githubUrl && (
          <a href={PORTFOLIO.githubUrl} target="_blank" rel="noopener noreferrer"
             style={{color:"#64748b",fontSize:12,textDecoration:"none"}}>
            GitHub
          </a>
        )}
        <span style={{color:"#334155",fontSize:12}}>
          {PORTFOLIO.name} · {PORTFOLIO.tagline}
        </span>
      </div>
    </div>
  );
}

// ─── APP ───────────────────────────────────────
export default function App() {
  const [view, setView] = useState("landing");
  const [selected, setSelected] = useState(null);

  if (view === "landing") {
    return <Landing onBrowse={()=>setView("browse")}/>;
  }

  if (view === "detail" && selected) {
    return (
      <div style={{padding:"20px 16px",fontFamily:"system-ui,sans-serif",maxWidth:780,margin:"0 auto"}}>
        <SongCard song={selected} onBack={()=>setView("browse")}/>
      </div>
    );
  }

  return (
    <div style={{padding:"20px 16px",fontFamily:"system-ui,sans-serif"}}>
      <Browse
        onSelect={s=>{setSelected(s);setView("detail");}}
        onHome={()=>setView("landing")}
      />
    </div>
  );
}
