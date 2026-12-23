export interface TimelineItem {
  id: string;
  type: "career" | "education";
  period: string;
  role: string;
  organization: string;
  location: string;
  badge: string;
  description: string;
  highlights: string[];
  skills: string[];
  /** Not confirmed yet. Shows a "Demo" mark; delete the line once the entry is right. */
  demo?: boolean;
}

export const TIMELINE: TimelineItem[] = [
  {
    id: "lead-swe",
    type: "career",
    period: "2024 – Present",
    role: "Lead Full Stack & AI Systems Architect",
    organization: "Tech Innovations & Independent Engineering",
    location: "Remote / Global",
    badge: "Current Role",
    description: "Spearheading modern web architectures, distributed Next.js 16 / React 19 apps, and autonomous agent workflows.",
    highlights: [
      "Architected distributed streaming applications achieving 99.98% uptime and sub-50ms TTFB.",
      "Deployed production AI copilot pipelines processing real-time multimodal embeddings.",
      "Engineered high-throughput microservices using TypeScript, Node.js, and PostgreSQL."
    ],
    skills: ["Next.js 16", "React 19", "TypeScript", "PyTorch", "Distributed Systems", "PostgreSQL", "Docker"],
    demo: true,
  },
  {
    id: "fullstack-researcher",
    type: "career",
    period: "2023 – 2024",
    role: "Full Stack Software Engineer & Technical Researcher",
    organization: "Apex Systems Lab",
    location: "Dhaka, Bangladesh / Hybrid",
    badge: "Engineering & Systems",
    description: "Focused on core web platform scalability, consensus protocol simulations, and enterprise API design.",
    highlights: [
      "Reduced client-side JavaScript hydration footprint by 45% using Next.js streaming server components.",
      "Simulated Byzantine Fault Tolerance (BFT) mesh resilience benchmarks across 128 distributed nodes worldwide.",
      "Built cross-platform REST & GraphQL APIs serving over 50,000 daily active requests."
    ],
    skills: ["Next.js", "Node.js", "Python", "BFT Consensus", "Redis", "GraphQL", "Tailwind CSS"],
    demo: true,
  },
  {
    id: "bsc-cse",
    type: "education",
    period: "2020 – 2024",
    role: "B.Sc. in Computer Science & Engineering (CSE)",
    organization: "Department of Computer Science & Engineering",
    location: "Dhaka, Bangladesh",
    badge: "Academic Degree",
    description: "Graduated with academic distinction. Special emphasis on Algorithms, Distributed Computing, Machine Learning, and Software Architecture.",
    highlights: [
      "Conducted undergraduate thesis on Generative AI loss convergence and neural model pruning.",
      "Dean's List awardee for academic excellence and problem-solving competition runner-up.",
      "Led university developer circle, mentoring 60+ junior students in modern web development."
    ],
    skills: ["Algorithms", "Data Structures", "Distributed Computing", "Deep Learning", "Database Architecture"],
    demo: true,
  },
  {
    id: "frontend-dev",
    type: "career",
    period: "2021 – 2023",
    role: "Frontend & Web Application Developer",
    organization: "Digital Solutions Studio",
    location: "Remote",
    badge: "Client & SaaS",
    description: "Engineered responsive, accessible single-page applications and client-side interfaces for SaaS products and e-commerce clients.",
    highlights: [
      "Delivered 12+ high-fidelity client applications on tight deadlines with comprehensive unit test coverage.",
      "Created a bespoke reusable design system and component library adopting WCAG AAA accessibility.",
      "Improved Core Web Vitals audit scores from 64 to 98 across 5 high-traffic client websites."
    ],
    skills: ["React", "JavaScript (ES6+)", "Tailwind CSS", "Framer Motion", "REST APIs", "Git"],
    demo: true,
  },
  {
    id: "certifications",
    type: "education",
    period: "2022 – Present",
    role: "Specialized Certifications & Continuous Research",
    organization: "Global Developer Ecosystems & Open Source",
    location: "Worldwide",
    badge: "Professional Mastery",
    description: "Active contributor to open-source software, technical speaker, and author of in-depth engineering deep dives.",
    highlights: [
      "Published 18+ technical research articles and tutorials read by 15,000+ engineers worldwide.",
      "Completed professional specializations in Cloud Architecture, Deep Learning, and Distributed Database Systems."
    ],
    skills: ["Open Source", "System Design", "Cloud Architecture", "Technical Writing", "DevOps"],
    demo: true,
  }
];
