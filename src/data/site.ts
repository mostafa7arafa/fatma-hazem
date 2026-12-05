export interface ExperienceItem {
  client: string;
  short: string;
  what: string;
  url?: string;
  /** Brand colour from the client's own cover or logo (light theme). */
  accent: string;
  /** Optional dark-theme accent; falls back to `accent`. */
  accentDark?: string;
  /** Store links: set only when the listing is confirmed. */
  appStore?: string;
  googlePlay?: string;
}

export interface EducationItem {
  program: string;
  institution: string;
  period: string;
}

export interface ProcessStep {
  label: string;
  title: string;
  text: string;
  screen: number;
}

export interface SystemItem {
  project: string;
  screen: number;
  tag: string;
  title: string;
  text: string;
}

export interface SiteData {
  name: 'Fatma Hazem';
  title: 'UI/UX & Product Designer';
  heroLine: string;
  heroLinePending: true;
  bio: string;
  email: string;
  linkedin: string;
  behance: string;
  cvPath: string;
  currentRole: {
    company: string;
    title: string;
    period: string;
  };
  experience: ExperienceItem[];
  processSteps: ProcessStep[];
  systems: SystemItem[];
  education: EducationItem[];
  tools: string[];
  skills: string[];
}

export const site: SiteData = {
  name: 'Fatma Hazem',
  title: 'UI/UX & Product Designer',
  heroLine: 'Fatma Hazem designs products that make complicated things feel simple.',
  heroLinePending: true,
  bio: 'Fatma studied Computer Science and AI at Helwan University, then trained in UI/UX at ITI. Since October 2024 she has designed web and app products at 34ML, and she builds her own sites in Framer.',
  email: 'fatmahazem233@gmail.com',
  linkedin: 'https://www.linkedin.com/in/fatma-hazem-38221b240',
  behance: 'https://www.behance.net/fatmahazem1',
  cvPath: '/cv/Fatma_Hazem_CV.pdf',
  currentRole: {
    company: '34ML',
    title: 'UI/UX Designer',
    period: 'Oct 2024 – present',
  },
  experience: [
    {
      client: 'Premium Card',
      accent: '#957D2E',
      accentDark: '#D2BD72',
      short: 'Website + app',
      what: "Designed and built the marketing website end to end in Framer, from wireframes to a responsive, launch-ready site, and designed the app's end-to-end flows: authentication, billing, voucher redemption and Waffarha offers.",
      url: 'https://premiumcard.net/',
      appStore: 'https://apps.apple.com/eg/app/premium-card/id551094202',
    },
    {
      client: 'Knfrm',
      accent: '#55BF14',
      short: 'Web',
      what: 'Designed core web pages for an e-signature and contract management platform, turning multi-step legal workflows into a clear, guided UI.',
      url: 'https://knfrm.com/',
    },
    {
      client: 'Lugmety',
      accent: '#D0AD6B',
      short: 'Website + research',
      what: 'Designed and built the website for a premium food delivery service in Saudi Arabia in Framer, and worked with the team on the app revamp: market research, user journeys and personas.',
      url: 'https://lugmety.com/',
    },
    {
      client: 'Argaam',
      accent: '#F38020',
      short: 'Leaderboard',
      what: "End-to-end design of the competition and leaderboard feature for Saudi Arabia's financial markets platform, from ranking logic and entry flow to the live leaderboard, plus Google and Apple sign-in flows.",
      appStore: 'https://apps.apple.com/app/id6705133734',
    },
    {
      client: '34ML Careers',
      accent: '#3B3C47',
      accentDark: '#C0C0BF',
      short: 'Careers page',
      what: 'Designed the Open Positions section of the company careers page, with a clear layout for browsing roles and applying.',
      url: 'https://34ml.com/careers/',
    },
  ],
  processSteps: [
    {
      label: 'Research',
      title: 'Personas',
      text: 'Rider and driver goals, motivations and frustrations.',
      screen: 2,
    },
    {
      label: 'Define',
      title: 'User flow',
      text: 'Every path from booking to arrival, before any screen.',
      screen: 5,
    },
    {
      label: 'Sketch',
      title: 'Paper sketches',
      text: 'Fast layouts on paper to test ideas cheaply.',
      screen: 7,
    },
    {
      label: 'Design',
      title: 'Final screens',
      text: 'The interface, built on what the research found.',
      screen: 0,
    },
  ],
  systems: [
    {
      project: 'ser-el-sanaa',
      screen: 7,
      tag: 'Ser El Sanaa / Design system',
      title: 'A component library for an Arabic-first shop',
      text: 'Radius, icons, inputs, colour scales and buttons, defined once and reused across the customer app, the landing page and the admin dashboard.',
    },
    {
      project: 'book-store',
      screen: 6,
      tag: 'Book Store / Colour',
      title: 'The 60/30/10 rule',
      text: 'An analogous palette, balanced so one colour leads and two support.',
    },
    {
      project: 'educational-dashboard',
      screen: 4,
      tag: 'Eduplex / Principles',
      title: 'Contrast, proximity, an 8 px rhythm',
      text: 'Visual principles annotated on the dashboard sidebar.',
    },
    {
      project: 'educational-dashboard',
      screen: 5,
      tag: 'Eduplex / Colour',
      title: 'A four-colour palette',
      text: 'Lime on deep ink, with one neutral for light mode.',
    },
  ],
  education: [
    {
      program: 'UI/UX Design Track',
      institution: 'Information Technology Institute (ITI)',
      period: '2024',
    },
    {
      program: 'B.Sc. Computer Science & Artificial Intelligence (Information Systems)',
      institution: 'Helwan University',
      period: '2019–2023',
    },
  ],
  tools: ['Figma', 'Framer', 'Photoshop', 'Illustrator', 'Jitter', 'HTML & CSS'],
  skills: [
    'User research',
    'Personas & journey mapping',
    'Information architecture',
    'Usability testing',
    'Design systems',
    'Wireframing & prototyping',
    'Motion & interaction design',
  ],
};

/** Anchor id of a 34ML client on the home page, e.g. `client-premium-card`. */
export function clientId(client: string): string {
  return `client-${client.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}
