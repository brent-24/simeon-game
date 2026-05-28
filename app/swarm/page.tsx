"use client";

import dynamic from "next/dynamic";
import { useState, useCallback } from "react";
import Link from "next/link";

const SwarmCanvas = dynamic(() => import("@/components/SwarmCanvas"), {
  ssr: false,
  loading: () => (
    <div style={{
      width: "100%", height: "100vh", background: "#020210",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      color: "white", fontFamily: "monospace", gap: 16,
    }}>
      <div style={{ fontSize: 40 }}>🤖</div>
      <div style={{ fontSize: 18, letterSpacing: 2 }}>DEPLOYING DROID ARMY...</div>
      <div style={{ opacity: 0.4, fontSize: 13 }}>Activating swarm protocols</div>
    </div>
  ),
});

export default function SwarmPage() {
  const [score,      setScore]      = useState(0);
  const [swarmCount, setSwarmCount] = useState(50);
  const [shipHealth, setShipHealth] = useState(5);
  const [missionComplete, setMissionComplete] = useState(false);
  const [isGameOver,      setIsGameOver]      = useState(false);
  const [hitFlash,        setHitFlash]        = useState(false);

  const handlePlayerHit = useCallback(() => {
    setHitFlash(true);
    setTimeout(() => setHitFlash(false), 260);
  }, []);

  const restart = () => window.location.reload();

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
    <div style={{ position: "relative", width: "100%", height: "100vh" }}>

      {/* Red flash when a droid is killed */}
      {hitFlash && (
        <div style={{
          position: "absolute", inset: 0, zIndex: 30,
          background: "rgba(255,0,0,0.18)", pointerEvents: "none",
        }} />
      )}

      {/* ── TOP LEFT: swarm strength ── */}
      <div style={{ position: "absolute", top: 16, left: 16, zIndex: 10, ...HUD_PANEL, minWidth: 205 }}>
        <div style={{ fontSize: 10, opacity: 0.45, letterSpacing: 3, marginBottom: 10 }}>
          DROID ARMY — SWARM COMMAND
        </div>
        <div style={{ marginBottom: 10 }}>⭐ Score: <strong>{score}</strong></div>
        <div style={{ fontSize: 10, opacity: 0.45, letterSpacing: 2, marginBottom: 6 }}>SWARM STRENGTH</div>
        <div style={{
          fontSize: 22, fontWeight: "bold",
          color: swarmCount > 20 ? "#4ade80" : swarmCount > 10 ? "#facc15" : "#ef4444",
        }}>
          {swarmCount}
          <span style={{ fontSize: 12, opacity: 0.5, fontWeight: "normal" }}> / 50 DROIDS</span>
        </div>
        <div style={{ marginTop: 6, height: 6, background: "rgba(255,255,255,0.1)", borderRadius: 3, overflow: "hidden" }}>
          <div style={{
            height: "100%", borderRadius: 3, transition: "all 0.3s",
            width: `${(swarmCount / 50) * 100}%`,
            background: swarmCount > 20 ? "#4ade80" : swarmCount > 10 ? "#facc15" : "#ef4444",
          }} />
        </div>
      </div>

      {/* ── TOP CENTER: starfighter health ── */}
      <div style={{
        position: "absolute", top: 16, left: "50%", transform: "translateX(-50%)",
        zIndex: 10, ...HUD_PANEL,
        border: `1px solid ${shipHealth <= 0 ? "rgba(74,222,128,0.5)" : "rgba(255,80,80,0.35)"}`,
        textAlign: "center", minWidth: 220,
      }}>
        <div style={{ fontSize: 10, opacity: 0.45, letterSpacing: 3, marginBottom: 8 }}>TARGET</div>
        <div style={{ fontSize: 12, marginBottom: 8, color: "#38bdf8" }}>🚀 Apex-7 Starfighter</div>
        <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
          {[1, 2, 3, 4, 5].map(p => (
            <div key={p} style={{
              width: 26, height: 26, borderRadius: 4,
              background: p <= shipHealth
                ? "linear-gradient(135deg,#7f1d1d,#dc2626)"
                : "rgba(255,255,255,0.07)",
              border: p <= shipHealth ? "1px solid #f87171" : "1px solid rgba(255,255,255,0.1)",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12,
              boxShadow: p <= shipHealth ? "0 0 6px rgba(239,68,68,0.4)" : "none",
              transition: "all 0.2s",
            }}>
              {p <= shipHealth ? "🔥" : ""}
            </div>
          ))}
        </div>
      </div>

      {/* ── TOP RIGHT: controls ── */}
      <div style={{ position: "absolute", top: 16, right: 16, zIndex: 10, ...HUD_PANEL }}>
        <div style={{ fontSize: 10, opacity: 0.45, letterSpacing: 2, marginBottom: 8 }}>CONTROLS</div>
        <div style={{ fontSize: 12, lineHeight: "1.9" }}>
          <div>↑ / ↓ &nbsp;— March forward / back</div>
          <div>← / → &nbsp;— Turn swarm</div>
          <div style={{ color: "#a78bfa" }}>A / D &nbsp;— Strafe left / right</div>
          <div style={{ color: "#4ade80", fontWeight: "bold", marginTop: 6 }}>
            SPACE — Fire all droids 🔫
          </div>
          <div style={{ opacity: 0.4, fontSize: 10, marginTop: 6 }}>
            Follow the gold beacon
          </div>
        </div>
      </div>

      {/* ── BOTTOM RIGHT: back ── */}
      <div style={{ position: "absolute", bottom: 16, right: 16, zIndex: 10, ...HUD_PANEL }}>
        <Link href="/" style={{ color: "#60a5fa", fontSize: 11, textDecoration: "none" }}>
          ← Change sides
        </Link>
      </div>

      {/* ── MISSION COMPLETE ── */}
      {missionComplete && !isGameOver && (
        <div style={{
          position: "absolute", inset: 0, zIndex: 20,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "rgba(0,0,0,0.55)", fontFamily: "monospace", color: "white",
        }}>
          <div style={{
            background: "rgba(0,20,0,0.95)", border: "2px solid #4ade80",
            borderRadius: 12, padding: "40px 60px", textAlign: "center",
            boxShadow: "0 0 50px rgba(74,222,128,0.2)",
          }}>
            <div style={{ fontSize: 52, marginBottom: 8 }}>🤖</div>
            <div style={{ fontSize: 26, letterSpacing: 3, color: "#4ade80", marginBottom: 6 }}>
              STARFIGHTER DESTROYED
            </div>
            <div style={{ opacity: 0.6, fontSize: 12, marginBottom: 4 }}>The swarm has prevailed</div>
            <div style={{ fontSize: 13, color: "#a3e635", marginBottom: 20 }}>
              Survivors: {swarmCount} / 50 droids
            </div>
            <div style={{ fontSize: 24, color: "#facc15", marginBottom: 28 }}>⭐ Score: {score}</div>
            <button onClick={restart} style={{
              background: "linear-gradient(135deg,#14532d,#16a34a)",
              color: "white", border: "2px solid #4ade80",
              borderRadius: 8, padding: "14px 36px",
              fontSize: 16, fontWeight: "bold", letterSpacing: 2, cursor: "pointer",
            }}>🤖 DEPLOY AGAIN</button>
          </div>
        </div>
      )}

      {/* ── GAME OVER ── */}
      {isGameOver && (
        <div style={{
          position: "absolute", inset: 0, zIndex: 20,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "rgba(0,0,0,0.7)", fontFamily: "monospace", color: "white",
        }}>
          <div style={{
            background: "rgba(30,0,0,0.95)", border: "2px solid #ef4444",
            borderRadius: 12, padding: "40px 60px", textAlign: "center",
            boxShadow: "0 0 50px rgba(239,68,68,0.2)",
          }}>
            <div style={{ fontSize: 52, marginBottom: 8 }}>💥</div>
            <div style={{ fontSize: 26, letterSpacing: 3, color: "#ef4444", marginBottom: 6 }}>
              SWARM ELIMINATED
            </div>
            <div style={{ opacity: 0.6, fontSize: 13, marginBottom: 20 }}>
              All droids destroyed
            </div>
            <div style={{ fontSize: 22, color: "#facc15", marginBottom: 28 }}>⭐ Score: {score}</div>
            <button onClick={restart} style={{
              background: "linear-gradient(135deg,#7f1d1d,#dc2626)",
              color: "white", border: "2px solid #ef4444",
              borderRadius: 8, padding: "14px 36px",
              fontSize: 16, fontWeight: "bold", letterSpacing: 2, cursor: "pointer",
            }}>🔄 REDEPLOY</button>
          </div>
        </div>
      )}

      <SwarmCanvas
        onScoreUpdate={setScore}
        onSwarmCountUpdate={setSwarmCount}
        onShipHealthUpdate={setShipHealth}
        onMissionComplete={() => setMissionComplete(true)}
        onGameOver={() => setIsGameOver(true)}
        onPlayerHit={handlePlayerHit}
      />
    </div>
  );
}
