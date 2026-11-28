import { describe, expect, it } from "vitest"

import { compact, initials, knockoutReason, ms, scoreTone, usd } from "@/lib/format"

describe("format helpers", () => {
  it("formats durations, money and counts", () => {
    expect(ms(850)).toBe("850 ms")
    expect(ms(4200)).toBe("4.2 s")
    expect(ms(null)).toBe("—")
    expect(usd(0)).toBe("$0")
    expect(usd(0.0042)).toBe("$0.0042")
    expect(compact(12500)).toBe("12.5K")
  })
  it("maps scores to the same bands as the backend", () => {
    expect(scoreTone(85)).toBe("text-success")
    expect(scoreTone(70)).toBe("text-brand")
    expect(scoreTone(20)).toBe("text-danger")
    expect(scoreTone(null)).toBe("text-muted-foreground")
  })
  it("builds initials", () => expect(initials("Ayesha Rahman")).toBe("AR"))
  it("humanises knockout reasons", () => {
    expect(knockoutReason("max_notice_weeks: notice 12 wks vs max 6")).toBe("Notice period: 12 wks vs max 6")
    expect(knockoutReason("min_years: 1 yrs vs required 2")).toBe("Experience: 1 yrs vs required 2")
    expect(knockoutReason("something else")).toBe("something else")
  })
})
