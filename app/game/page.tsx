"use client";

import dynamic from "next/dynamic";
import { useState, useEffect, useCallback } from "react";
import { loadGameState } from "@/lib/gameState";

const GameCanvas = dynamic(() => import("@/components/GameCanvas"), {
  ssr: false,
  loading: () => (
    <div style={{
      width:"100%", height:"100vh", background:"#020210",
      display:"flex", flexDirection:"column",
      alignItems:"center", justifyContent:"center",
      color:"white", fontFamily:"monospace", gap:16,
    }}>
      <div style={{ fontSize:40 }}>🚀</div>
      <div style={{ fontSize:18, letterSpacing:2 }}>INITIALIZING ENGINES...</div>
      <div style={{ opacity:0.4, fontSize:13 }}>Charging hyperspace core</div>
    </div>
  ),
});

export default function GamePage() {
  const [score,          setScore]          = useState(0);
  const [missionStatus,  setMissionStatus]  = useState<"idle"|"active"|"complete">("active");
  const [walkerHealth,   setWalkerHealth]   = useState(5);
  const [tankHealth,     setTankHealth]     = useState(3);
  const [playerShields,  setPlayerShields]  = useState(3);
  const [missionComplete,setMissionComplete]= useState(false);
  const [isGameOver,     setIsGameOver]     = useState(false);
  const [hitFlash,       setHitFlash]       = useState(false);

  useEffect(() => {
    const s = loadGameState();
    setScore(s.score);
    setMissionStatus(s.missionStatus);
    setWalkerHealth(s.walkerHealth ?? 5);
    setPlayerShields(s.playerShields ?? 3);
    setMissionComplete(s.missionComplete ?? false);
  }, []);

  const handlePlayerHit = useCallback(() => {
    setHitFlash(true);
    setTimeout(() => setHitFlash(false), 260);
  }, []);

  const restart = () => {
    localStorage.removeItem("orion-game-state");
    window.location.reload();
  };

  const HUD_PANEL = {
    background: "rgba(0,0,20,0.82)",
    border: "1px solid rgba(100,150,255,0.28)",
    backdropFilter: "blur(4px)",
    borderRadius: 8,
    fontFamily: "monospace",
    color: "white",
    padding: "13px 17px",
  } as React.CSSProperties;

  return (
    <div style={{ position:"relative", width:"100%", height:"100vh" }}>

      {/* RED HIT FLASH */}
      {hitFlash && (
        <div style={{
          position:"absolute", inset:0, zIndex:30,
          background:"rgba(255,0,0,0.22)", pointerEvents:"none",
        }}/>
      )}

      {/* ── TOP LEFT: shields + score ── */}
      <div style={{ position:"absolute", top:16, left:16, zIndex:10, ...HUD_PANEL, minWidth:195 }}>
        <div style={{ fontSize:10, opacity:0.45, letterSpacing:3, marginBottom:10 }}>
          STAR KNIGHT — ORION SECTOR
        </div>
        <div style={{ marginBottom:10 }}>⭐ Score: <strong>{score}</strong></div>
        <div style={{ fontSize:10, opacity:0.45, letterSpacing:2, marginBottom:5 }}>SHIELDS</div>
        <div style={{ display:"flex", gap:6 }}>
          {[1,2,3].map(pip => (
            <div key={pip} style={{
              width:28, height:28, borderRadius:4,
              background: pip <= playerShields
                ? "linear-gradient(135deg,#1d4ed8,#3b82f6)"
                : "rgba(255,255,255,0.07)",
              border: pip <= playerShields ? "1px solid #60a5fa" : "1px solid rgba(255,255,255,0.1)",
              display:"flex", alignItems:"center", justifyContent:"center", fontSize:14,
              boxShadow: pip <= playerShields ? "0 0 8px rgba(59,130,246,0.5)" : "none",
              transition:"all 0.2s",
            }}>
              {pip <= playerShields ? "🛡️" : ""}
            </div>
          ))}
        </div>
      </div>

      {/* ── TOP CENTER: objectives ── */}
      <div style={{
        position:"absolute", top:16, left:"50%", transform:"translateX(-50%)",
        zIndex:10, ...HUD_PANEL,
        border: `1px solid ${missionComplete ? "rgba(74,222,128,0.5)" : "rgba(255,80,80,0.35)"}`,
        textAlign:"center", minWidth:260,
      }}>
        {missionComplete ? (
          <div style={{ color:"#4ade80", fontSize:14, letterSpacing:2 }}>
            ⚡ ALL ENEMIES DESTROYED
          </div>
        ) : (
          <>
            <div style={{ fontSize:10, opacity:0.45, letterSpacing:3, marginBottom:8 }}>OBJECTIVES</div>

            {/* Walker health */}
            <div style={{ marginBottom:8 }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
                <span style={{ fontSize:11, color: walkerHealth > 0 ? "#f87171" : "#4ade80" }}>
                  {walkerHealth > 0 ? "🦾 Titan Walker" : "✓ Titan Walker"}
                </span>
                <span style={{ fontSize:10, opacity:0.5 }}>{walkerHealth}/5</span>
              </div>
              <div style={{ display:"flex", gap:3 }}>
                {[1,2,3,4,5].map(p => (
                  <div key={p} style={{
                    flex:1, height:7, borderRadius:2,
                    background: p <= walkerHealth ? `hsl(${p*18},85%,50%)` : "rgba(255,255,255,0.08)",
                    transition:"background 0.3s",
                  }}/>
                ))}
              </div>
            </div>

            {/* Tank health */}
            <div>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
                <span style={{ fontSize:11, color: tankHealth > 0 ? "#fb923c" : "#4ade80" }}>
                  {tankHealth > 0 ? "🛸 Sentinel Tank" : "✓ Sentinel Tank"}
                </span>
                <span style={{ fontSize:10, opacity:0.5 }}>{tankHealth}/3</span>
              </div>
              <div style={{ display:"flex", gap:3 }}>
                {[1,2,3].map(p => (
                  <div key={p} style={{
                    flex:1, height:7, borderRadius:2,
                    background: p <= tankHealth ? "#f97316" : "rgba(255,255,255,0.08)",
                    transition:"background 0.3s",
                  }}/>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── TOP RIGHT: controls ── */}
      <div style={{ position:"absolute", top:16, right:16, zIndex:10, ...HUD_PANEL }}>
        <div style={{ fontSize:10, opacity:0.45, letterSpacing:2, marginBottom:8 }}>CONTROLS</div>
        <div style={{ fontSize:12, lineHeight:"1.9" }}>
          <div style={{ opacity:0.4, fontSize:10, letterSpacing:1, marginBottom:2 }}>RIGHT HAND</div>
          <div>↑ / ↓ &nbsp;— Forward / Back</div>
          <div>← / → &nbsp;— Turn left / right</div>
          <div style={{ opacity:0.4, fontSize:10, letterSpacing:1, marginTop:6, marginBottom:2 }}>LEFT HAND</div>
          <div style={{ color:"#38bdf8" }}>W / S &nbsp;— Fly up / down</div>
          <div style={{ color:"#a78bfa" }}>A / D &nbsp;— Strafe left / right</div>
          <div style={{ color:"#4ade80", fontWeight:"bold", marginTop:6 }}>
            SPACE — Fire 🔫
          </div>
        </div>
      </div>

      {/* ── BOTTOM RIGHT: save + reset ── */}
      <div style={{
        position:"absolute", bottom:16, right:16, zIndex:10, ...HUD_PANEL,
        display:"flex", flexDirection:"column", gap:8, alignItems:"flex-end",
      }}>
        <div style={{ opacity:0.4, fontSize:11 }}>💾 Auto-saved</div>
        <button onClick={restart} style={{
          background:"rgba(80,0,0,0.6)", color:"#ff8888",
          border:"1px solid rgba(255,100,100,0.3)",
          borderRadius:4, padding:"5px 10px", cursor:"pointer", fontSize:11,
        }}>RESET</button>
      </div>

      {/* ── MISSION COMPLETE ── */}
      {missionComplete && !isGameOver && (
        <div style={{
          position:"absolute", inset:0, zIndex:20,
          display:"flex", alignItems:"center", justifyContent:"center",
          background:"rgba(0,0,0,0.55)", fontFamily:"monospace", color:"white",
        }}>
          <div style={{
            background:"rgba(0,20,0,0.95)", border:"2px solid #4ade80",
            borderRadius:12, padding:"40px 60px", textAlign:"center",
            boxShadow:"0 0 50px rgba(74,222,128,0.2)",
          }}>
            <div style={{ fontSize:52, marginBottom:8 }}>⚡</div>
            <div style={{ fontSize:26, letterSpacing:3, color:"#4ade80", marginBottom:6 }}>
              MISSION COMPLETE
            </div>
            <div style={{ opacity:0.6, fontSize:12, marginBottom:4 }}>
              All enemies destroyed
            </div>
            <div style={{ fontSize:12, color:"#60a5fa", marginBottom:20 }}>
              Shields remaining: {playerShields} / 3
            </div>
            <div style={{ fontSize:24, color:"#facc15", marginBottom:28 }}>
              ⭐ Score: {score}
            </div>
            <button onClick={restart} style={{
              background:"linear-gradient(135deg,#14532d,#16a34a)",
              color:"white", border:"2px solid #4ade80",
              borderRadius:8, padding:"14px 36px",
              fontSize:16, fontWeight:"bold", letterSpacing:2, cursor:"pointer",
            }}>🚀 PLAY AGAIN</button>
          </div>
        </div>
      )}

      {/* ── GAME OVER ── */}
      {isGameOver && (
        <div style={{
          position:"absolute", inset:0, zIndex:20,
          display:"flex", alignItems:"center", justifyContent:"center",
          background:"rgba(0,0,0,0.7)", fontFamily:"monospace", color:"white",
        }}>
          <div style={{
            background:"rgba(30,0,0,0.95)", border:"2px solid #ef4444",
            borderRadius:12, padding:"40px 60px", textAlign:"center",
            boxShadow:"0 0 50px rgba(239,68,68,0.2)",
          }}>
            <div style={{ fontSize:52, marginBottom:8 }}>💥</div>
            <div style={{ fontSize:26, letterSpacing:3, color:"#ef4444", marginBottom:6 }}>
              SHIELDS DEPLETED
            </div>
            <div style={{ opacity:0.6, fontSize:13, marginBottom:20 }}>
              The enemy overwhelmed your ship
            </div>
            <div style={{ fontSize:22, color:"#facc15", marginBottom:28 }}>
              ⭐ Score: {score}
            </div>
            <button onClick={restart} style={{
              background:"linear-gradient(135deg,#7f1d1d,#dc2626)",
              color:"white", border:"2px solid #ef4444",
              borderRadius:8, padding:"14px 36px",
              fontSize:16, fontWeight:"bold", letterSpacing:2, cursor:"pointer",
            }}>🔄 TRY AGAIN</button>
          </div>
        </div>
      )}

      <GameCanvas
        onScoreUpdate={setScore}
        onMissionUpdate={setMissionStatus}
        onWalkerHealthUpdate={setWalkerHealth}
        onTankHealthUpdate={setTankHealth}
        onShieldUpdate={setPlayerShields}
        onMissionComplete={() => setMissionComplete(true)}
        onGameOver={() => setIsGameOver(true)}
        onPlayerHit={handlePlayerHit}
      />
    </div>
  );
}
