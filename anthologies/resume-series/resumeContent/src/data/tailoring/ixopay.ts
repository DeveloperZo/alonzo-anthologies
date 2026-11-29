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
// states who Zo is in two sentences and leaves the evidence to the bullets. People leadership and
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
      'Engineering manager at Progyny, leading the team that runs a benefits platform for 7 million covered lives. Came to management through architecture: years of designing payment, lending, and healthcare systems on Azure and .NET, then carrying them in production. Before Progyny, managed five teams through their leads at Inspire11, and served as interim director of engineering at a fintech lender.',
    competencies: {
      'Technology Leadership':
        'Hires and leads engineering teams, runs one-on-ones and career development, and drives delivery from planning through production.',
      'Development Practices':
        'Establishes engineering standards around code quality, testing, CI/CD, and production support.',
    },
  },
  quests: {
    1: {
      order: ['team', 'planning', 'design', 'ai-sdlc', 'architects'],
    },
    2: {
      description:
        'Managed five engineering teams through their leads on a single product, and set the software architecture they built on.',
      order: ['mentoring', 'velocity', 'ui-architecture', 'requirements', 'component-library'],
      accomplishments: {
        mentoring: {
          description:
            'Mentored the leads and senior developers across the five teams, and guided developers at every level on the architecture.',
        },
      },
    },
    3: {
      order: ['people', 'engagements', 'payments', 'claims', 'saas-rebuild', 'scaffolding', 'stack'],
      accomplishments: {
        payments: {
          description:
            "Certified a client's commerce system with FreedomPay for payment processing to meet payment security requirements.",
        },
        people: {
          description:
            "Ran one-on-ones and career development for the development team, and contributed to the firm's AI strategy.",
        },
      },
    },
    4: {
      description:
        'Led engineering on a fintech lending platform on Azure, rising from senior developer to team lead to interim director of engineering.',
      order: ['kpis', 'ceo-investors', 'operations', 'refactor', 'microservices', 'dotnet-core'],
      accomplishments: {
        refactor: {
          description:
            'Refactored the whole lending application onto a service-repository pattern in three months, turning negative sprint velocity positive.',
        },
        'dotnet-core': {
          description:
            "Began moving the apps from .NET Framework to .NET Core on day one, improving performance and setting technical direction.",
        },
        operations: {
          description:
            'Owned high availability and operational reliability for a customer payment portal, handling every deployment, production incident and escalation day and night with Application Insights, and ran root cause analysis and corrective actions after each outage.',
        },
      },
    },
  },
};

export default ixopay;
