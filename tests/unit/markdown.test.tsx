import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { Markdown } from "@/components/agent/markdown"

describe("Markdown", () => {
  it("renders headings, bold, inline code and lists", () => {
    const { container } = render(<Markdown text={"## Shortlist\n- **Ayesha** — `93`\n- Daniel\n\n1. Interview\n2. Decide"} />)
    expect(screen.getByText("Shortlist")).toBeInTheDocument()
    expect(screen.getByText("Ayesha").tagName).toBe("STRONG")
    expect(screen.getByText("93").tagName).toBe("CODE")
    expect(container.querySelectorAll("ul li")).toHaveLength(2)
    expect(container.querySelectorAll("ol li")).toHaveLength(2)
  })

  it("never renders raw HTML", () => {
    const { container } = render(<Markdown text={'<img src=x onerror="alert(1)"> hello'} />)
    expect(container.querySelector("img")).toBeNull()
    expect(container.textContent).toContain("<img")
  })
})
