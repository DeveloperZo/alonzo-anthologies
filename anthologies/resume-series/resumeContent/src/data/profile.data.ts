import { applyProfileTailoring } from './tailoring';

const baseSummary =
  "Software architect and principal engineer with over a decade of experience building and running production systems. Modernizes complex systems, sets technical direction across teams, and integrates AI across the software development lifecycle.";

const baseCompetencies = [
  {
    title: "Software Architecture",
    body: "Designs scalable, maintainable systems that balance business needs, technical constraints, and long-term sustainability.",
  },
  {
    title: "Enterprise Integration",
    body: "Connects complex systems through APIs, service-oriented architectures, and integration patterns that adapt to changing requirements.",
  },
  {
    title: "Systems Thinking",
    body: "Analyzes how systems, teams, and incentives interact to identify changes that improve outcomes across the organization.",
  },
  {
    title: "Development Practices",
    body: "Establishes engineering standards around code quality, testing, CI/CD, and maintainable software design.",
  },
  {
    title: "AI & Technology Modernization",
    body: "Modernizes legacy systems and applies AI across the software development lifecycle to accelerate delivery without compromising engineering standards.",
  },
  {
    title: "Technology Leadership",
    body: "Sets technical direction, leads cross-functional engineering teams, and drives delivery from planning through production.",
  },
];

// The resume's one Skills section: each competency theme with the named tools behind it, for ATS keyword matching.
// List only what the experience entries or their overlays back up. The prose competencies above feed the site's timeline.
export const skills = [
  { group: "Architecture", items: ["Microservices", "Multi-tenant", "SOA", "CQRS", "Distributed systems"] },
  { group: "Languages & Frameworks", items: ["C#", "TypeScript", "JavaScript", "SQL", ".NET", "Python", "Entity Framework", "SignalR", "React"] },
  { group: "Cloud & Data", items: ["Azure", "AWS", "Cloud-native", "Docker", "CI/CD", "SQL Server", "PostgreSQL"] },
  { group: "Operations", items: ["Incident management & response", "Root cause analysis", "Observability (Application Insights, CloudWatch, Datadog)"] },
  { group: "Quality & Compliance", items: ["Automated testing", "HIPAA & PHI compliance"] },
  { group: "Delivery", items: ["Agile delivery", "Jira", "Confluence", "Slack", "Azure DevOps"] },
  { group: "AI & Modernization", items: ["AI-assisted SDLC (Claude, Codex, Cursor)", "Legacy modernization"] },
  { group: "Leadership", items: ["Technical leadership", "Cross-team planning", "Executive communication", "Engineering management", "People leadership", "Performance management", "Coaching & mentoring", "Hiring engineering teams"] },
];

// Leadership outside paid work, and awards. Periods are printed as written because some are year-only.
export const leadership = [
  {
    role: "Vice-Chairperson, National Conference Planning Committee",
    organization: "National Society of Black Engineers (NSBE)",
    period: "May 2014 – Mar 2015",
    detail: "Managed a group of 25 and owned logistics and content for a $3.5 million conference with over 10,000 attendees.",
  },
  {
    role: "Mentor",
    organization: "iMentor",
    period: "2014 – 2017",
    detail: "Mentored a student for three years through the transition from high school to college.",
  },
];

export const awards = [
  "IT Career Foundation Graduate, Boeing (2016)",
  "City of Anaheim Recognition Award (2014)",
];

// Applies the tailoring overlay named by REACT_APP_TAILORING, if any. With no overlay these are the base values and targetRole is undefined.
const profile = applyProfileTailoring({ professionalSummary: baseSummary, coreCompetencies: baseCompetencies });

export const professionalSummary = profile.professionalSummary;
export const coreCompetencies = profile.coreCompetencies;
export const targetRole = profile.targetRole;
