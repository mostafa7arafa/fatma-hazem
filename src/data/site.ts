export interface ExperienceItem {
  client: string;
  what: string;
  url?: string;
}

export interface EducationItem {
  program: string;
  institution: string;
  period: string;
}

export interface SiteData {
  name: 'Fatma Hazem';
  title: 'UI/UX & Product Designer';
  heroLine: string;
  heroLinePending: true;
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
  education: EducationItem[];
  tools: string[];
  skills: string[];
}

export const site: SiteData = {
  name: 'Fatma Hazem',
  title: 'UI/UX & Product Designer',
  heroLine: 'I turn complex financial and transactional workflows into simple, intuitive interfaces.',
  heroLinePending: true,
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
      what: "Designed and built the marketing website end to end in Framer, from wireframes to a responsive, launch-ready site, and designed the app's end-to-end flows: authentication, billing, voucher redemption and Waffarha offers.",
      url: 'https://premiumcard.net/',
    },
    {
      client: 'Knfrm',
      what: 'Designed core web pages for an e-signature and contract management platform, turning multi-step legal workflows into a clear, guided UI.',
      url: 'https://knfrm.com/',
    },
    {
      client: 'Lugmety',
      what: 'Designed and built the website for a premium food delivery service in Saudi Arabia in Framer, and worked with the team on the app revamp: market research, user journeys and personas.',
      url: 'https://lugmety.com/',
    },
    {
      client: 'Argaam',
      what: "End-to-end design of the competition and leaderboard feature for Saudi Arabia's financial markets platform, from ranking logic and entry flow to the live leaderboard, plus Google and Apple sign-in flows.",
    },
    {
      client: '34ML Careers',
      what: 'Designed the Open Positions section of the company careers page, with a clear layout for browsing roles and applying.',
      url: 'https://34ml.com/careers/',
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
