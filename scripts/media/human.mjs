// Human looking pointer and typing for screen recordings. The headless browser draws no cursor,
// so a small overlay follows real mouse events; movement uses eased curves with jitter and pauses.

export const CURSOR_SCRIPT = () => {
  const install = () => {
    if (document.getElementById("__cursor")) return
    const c = document.createElement("div")
    c.id = "__cursor"
    c.innerHTML = `<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2.5l15.5 9.2-6.7 1.6 3.9 7.3-2.6 1.4-3.9-7.3L5 19.7z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`
    Object.assign(c.style, { position: "fixed", left: "0", top: "0", zIndex: "2147483647", pointerEvents: "none",
      transform: "translate(-3px,-2px)", filter: "drop-shadow(0 1px 1.5px rgba(0,0,0,.35))", transition: "opacity .2s" })
    document.documentElement.appendChild(c)
    const saved = JSON.parse(sessionStorage.getItem("__cursor") || '{"x":760,"y":440}')
    const place = (x, y) => { c.style.left = x + "px"; c.style.top = y + "px"; sessionStorage.setItem("__cursor", JSON.stringify({ x, y })) }
    place(saved.x, saved.y)
    addEventListener("mousemove", (e) => place(e.clientX, e.clientY), true)
    addEventListener("mousedown", (e) => {
      const r = document.createElement("div")
      Object.assign(r.style, { position: "fixed", left: e.clientX - 14 + "px", top: e.clientY - 14 + "px", width: "28px", height: "28px",
        borderRadius: "50%", border: "2px solid rgba(20,184,166,.85)", background: "rgba(20,184,166,.18)", zIndex: "2147483646",
        pointerEvents: "none", transform: "scale(.4)", opacity: "1", transition: "transform .35s ease-out, opacity .45s ease-out" })
      document.documentElement.appendChild(r)
      requestAnimationFrame(() => { r.style.transform = "scale(1.25)"; r.style.opacity = "0" })
      setTimeout(() => r.remove(), 500)
      c.firstChild.style.transform = "scale(.88)"
    }, true)
    addEventListener("mouseup", () => { c.firstChild.style.transform = "" }, true)
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install)
  else install()
}

const rand = (a, b) => a + Math.random() * (b - a)
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export function human(page) {
  let pos = { x: 760, y: 440 }

  async function moveTo(x, y, { fast = false } = {}) {
    const from = { ...pos }
    const dist = Math.hypot(x - from.x, y - from.y)
    if (dist < 2) return
    const overshoot = !fast && dist > 260 && Math.random() < 0.35
    const target = overshoot ? { x: x + (x - from.x) * rand(0.03, 0.07), y: y + (y - from.y) * rand(0.03, 0.07) } : { x, y }
    const dur = Math.min(1100, (fast ? 180 : 320) + dist * rand(0.55, 0.85))
    const steps = Math.max(8, Math.round(dur / 16))
    // cubic bezier with control points pushed off the straight line
    const nx = -(target.y - from.y) / (dist || 1), ny = (target.x - from.x) / (dist || 1)
    const bend = rand(-0.18, 0.18) * dist
    const c1 = { x: from.x + (target.x - from.x) * 0.3 + nx * bend, y: from.y + (target.y - from.y) * 0.3 + ny * bend }
    const c2 = { x: from.x + (target.x - from.x) * 0.75 + nx * bend * 0.4, y: from.y + (target.y - from.y) * 0.75 + ny * bend * 0.4 }
    for (let i = 1; i <= steps; i++) {
      const t = ease(i / steps), u = 1 - t
      const px = u * u * u * from.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * target.x
      const py = u * u * u * from.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * target.y
      await page.mouse.move(px + rand(-0.6, 0.6), py + rand(-0.6, 0.6))
      await page.waitForTimeout(16)
    }
    pos = { ...target }
    if (overshoot) { await page.waitForTimeout(rand(60, 140)); pos = target; await moveTo(x, y, { fast: true }) }
    await page.mouse.move(x, y); pos = { x, y }
  }

  async function pointAt(locator) {
    await locator.scrollIntoViewIfNeeded()
    const b = await locator.boundingBox()
    if (!b) throw new Error("no box")
    const x = b.x + b.width * rand(0.35, 0.65), y = b.y + b.height * rand(0.38, 0.62)
    await moveTo(x, y)
    return { x, y }
  }

  async function click(locator, { pause = [180, 420] } = {}) {
    await pointAt(locator)
    await page.waitForTimeout(rand(...pause))
    await page.mouse.down(); await page.waitForTimeout(rand(60, 120)); await page.mouse.up()
    await page.waitForTimeout(rand(250, 500))
  }

  async function type(text, { min = 45, max = 140 } = {}) {
    for (const ch of text) {
      await page.keyboard.type(ch)
      let d = rand(min, max)
      if (ch === " ") d += rand(20, 90)
      if (/[.,:;]/.test(ch)) d += rand(120, 300)
      if (Math.random() < 0.03) d += rand(250, 600)
      await page.waitForTimeout(d)
    }
  }

  async function press(key) { await page.waitForTimeout(rand(120, 300)); await page.keyboard.press(key); await page.waitForTimeout(rand(200, 400)) }

  // Small idle movements while waiting, like a hand resting on the mouse
  async function idle(ms) {
    const end = Date.now() + ms
    while (Date.now() < end) {
      const left = end - Date.now()
      if (Math.random() < 0.45 && left > 900) {
        await moveTo(Math.max(30, Math.min(1500, pos.x + rand(-60, 60))), Math.max(30, Math.min(830, pos.y + rand(-40, 40))), { fast: true })
      }
      await page.waitForTimeout(Math.min(left, rand(700, 1600)))
    }
  }

  async function scroll(dy, ms = 1500) {
    const steps = Math.max(6, Math.round(ms / 50))
    let done = 0
    for (let i = 1; i <= steps; i++) {
      const target = dy * ease(i / steps)
      await page.mouse.wheel(0, target - done); done = target
      await page.waitForTimeout(50 + rand(-10, 15))
    }
    await page.waitForTimeout(rand(200, 450))
  }

  return { moveTo, pointAt, click, type, press, idle, scroll, get pos() { return pos } }
}
