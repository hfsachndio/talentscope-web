import { ImageResponse } from "next/og"

export const alt = "TalentScope — evidence-based AI screening for any role"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
                    padding: 72, background: "#0f141b", color: "#eef2f6", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: "#14998b", display: "flex", alignItems: "center",
                        justifyContent: "center", fontSize: 30, fontWeight: 700 }}>TS</div>
          <div style={{ fontSize: 40, fontWeight: 700 }}>TalentScope</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05 }}>From a stack of CVs to a shortlist you can defend.</div>
          <div style={{ fontSize: 30, color: "#9aa7b4" }}>
            LangGraph Deep Agent - blind scoring, verified evidence, human-approved outreach, any role
          </div>
        </div>
        <div style={{ display: "flex", gap: 14, fontSize: 24, color: "#5fd3c4" }}>
          <span>Next.js</span><span>/</span><span>Supabase</span><span>/</span><span>LangGraph</span><span>/</span><span>Gemini</span>
        </div>
      </div>
    ),
    size,
  )
}
