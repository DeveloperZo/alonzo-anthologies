// src/data/tailoring/ixopay.ts
// IXOPAY, Engineering Manager over two teams that own tokenization, network token, and compliance
// services for a global payment platform.
// Posting asks: people leadership (1-on-1s, hiring, performance, career growth), ownership of delivery
// commitments, escalations and updates to leadership, incident response and shared production support,
// working knowledge of .NET, SQL Server, and Azure, secure development with PCI DSS, and responsible
// adoption of AI-assisted development. Payments or fintech, payment processor integrations, and
// managing more than one team are preferred.
//
// Zo, 2026-11-28: manager-first (an IC framing was tried and reverted the same day). The summary
// states who Zo is in two sentences and leaves the evidence to the bullets (Zo, 2026-11-29: no
// numbers, employers or details; written in the register of Zo's own prior summary, which Zo
// preferred over an AI-sounding draft). People leadership and
// delivery ownership lead each entry, then production ownership on the Lendr payment portal, the
// FreedomPay payment-processor certification, and work under HIPAA.
// Zo, 2026-11-29: at Inspire11 Zo managed five teams through their leads, which answers the
// posting's multi-team preference. It does not claim PCI DSS or tokenization (Zo, 2026-11-28:
// neither was in scope). targetRole stays unset (see the resume-tailor skill).
import type { Tailoring } from './types';

const ixopay: Tailoring = {
  id: 'ixopay',
  company: 'IXOPAY',
  role: 'Engineering Manager',
  profile: {
    professionalSummary:
      'Engineering manager with over a decade in software development, leading teams that build and run payment, lending, and healthcare systems on .NET, Azure, and AWS. Proven at managing multiple teams, modernizing legacy systems, and owning production reliability. Aligns technical strategy with business objectives and grows the engineers who deliver it.',
    competencies: {
      'Technology Leadership':
        'Hires and leads engineering teams, runs one-on-ones and career development, and drives delivery from planning through production.',
      'Development Practices':
        'Establishes engineering standards around code quality, testing, CI/CD, and production support.',
    },
  },
  quests: {
    1: {
      order: ['team', 'planning', 'ai-sdlc', 'architects', 'design'],
      accomplishments: {
        team: {
          description:
            'Hired, led, and ran performance reviews for a team of five engineers owning authentication, content, Salesforce integrations, enrollment, and eligibility.',
        },
        design: {
          description:
            "Led system design for 30% of the platform's stories, and did the up-front analysis and initial solution for the team's tickets.",
        },
      },
    },
    2: {
      description:
        'Managed five engineering teams through their leads on a single product, and set the software architecture they built on.',
      order: ['velocity', 'mentoring', 'component-library', 'ui-architecture', 'requirements'],
      accomplishments: {
        mentoring: {
          description: 'Mentored the leads and senior developers across the five teams, including on the architecture.',
        },
        velocity: {
          description:
            'Raised delivery throughput 40% across the five teams through architecture changes and simpler development workflows, and sustained the gain.',
        },
        'component-library': {
          description:
            'Created a shared component library from Figma designs that sped up delivery across teams and drove a $2M project extension. It is still in use.',
        },
      },
    },
    3: {
      order: ['engagements', 'payments', 'people', 'claims', 'saas-rebuild', 'scaffolding', 'stack'],
      accomplishments: {
        payments: {
          description:
            "Took a client's commerce system through FreedomPay certification for payment processing, meeting its payment security requirements.",
        },
        people: {
          description: 'Ran one-on-ones and career development for the development team.',
        },
      },
    },
    4: {
      description:
        'Led engineering on a fintech lending platform on Azure, rising from senior developer to team lead to interim director of engineering.',
      order: ['kpis', 'operations', 'ceo-investors', 'refactor', 'microservices', 'dotnet-core'],
      accomplishments: {
        kpis: {
          description:
            'Met KPI targets as interim director while managing the developers and an offshore QA team, then onboarded the incoming CTO.',
        },
        'ceo-investors': {
          description: 'Presented technical strategy to the CEO and investors.',
        },
        refactor: {
          description:
            'Refactored the whole lending application onto a service-repository pattern in three months, turning negative sprint velocity positive.',
        },
        'dotnet-core': {
          description:
            'Started the move from .NET Framework to .NET Core, improving performance and setting technical direction.',
        },
        operations: {
          description:
            'Owned availability and reliability for a customer payment portal, handling deployments, production incidents, and escalations with Application Insights, and ran root cause analysis and corrective actions after each outage.',
        },
      },
    },
  },
};

export default ixopay;
