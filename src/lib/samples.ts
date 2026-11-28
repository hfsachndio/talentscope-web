/** Mirrors the agent's sample pack (GET /v1/samples) so the picker renders instantly. */
export interface SampleRole {
  key: string
  title: string
  domain: string
  blurb: string
  files: string[]
}

export const SAMPLE_ROLES: SampleRole[] = [
  {
    key: "customer-success",
    title: "Customer Success Manager",
    domain: "B2B SaaS",
    blurb: "Retention-focused CSM role. Includes a VP-titled keyword-stuffer and a strong fit blocked by a 12-week notice period.",
    files: ["Sara_Mendes_CV.pdf", "Kwame_Asante_CV.docx", "Priya_Nair_CV.pdf", "Tom_Becker_CV.pdf", "Lina_Haddad_CV.docx"],
  },
  {
    key: "icu-nurse",
    title: "Registered Nurse — ICU",
    domain: "Healthcare",
    blurb: "Adult intensive care. Includes overlapping full-time posts and two candidates missing mandatory ACLS or experience.",
    files: ["Grace_Okonkwo_CV.pdf", "Daniel_Reyes_CV.docx", "Hannah_Schmidt_CV.pdf", "Ahmed_Raza_CV.pdf", "Chloe_Martin_CV.docx"],
  },
  {
    key: "senior-accountant",
    title: "Senior Accountant",
    domain: "Finance",
    blurb: "Multi-entity IFRS close. Includes a skills-list padder and a strong US-GAAP-only CPA knocked out by the IFRS rule.",
    files: ["Wei_Zhang_CV.pdf", "Fatima_Noor_CV.docx", "James_Whitfield_CV.pdf", "Maria_Kowalski_CV.pdf", "Ravi_Menon_CV.docx"],
  },
]
