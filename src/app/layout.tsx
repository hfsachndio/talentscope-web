import type { Metadata } from "next"
import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"

import { ThemeProvider } from "@/components/brand/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

import "./globals.css"

export const metadata: Metadata = {
  title: { default: "TalentScope — evidence-based AI screening", template: "%s · TalentScope" },
  description: "A LangGraph Deep Agent that turns a stack of CVs into a defensible shortlist: blind scoring, verified evidence, knockout rules and human-approved outreach.",
  metadataBase: new URL("https://talentscope-web.vercel.app"),
  openGraph: { title: "TalentScope", description: "From 200 CVs to 5 interviews — with receipts.", type: "website" },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${GeistSans.variable} ${GeistMono.variable} font-sans`}>
        <ThemeProvider>
          <TooltipProvider delayDuration={200}>
            {children}
            <Toaster position="bottom-right" richColors closeButton />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
