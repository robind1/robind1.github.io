export type ZoneId =
  | 'work'
  | 'ventures'
  | 'genomics'
  | 'stack'
  | 'about'
  | 'contact';

export type ProjectDomainZone =
  | 'genomics'
  | 'fhir'
  | 'immunology'
  | 'microbiome'
  | 'cv';

export interface StudioProject {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  teaser: string;
  tags: string[];
  dateLabel: string;
  href: string;
  zones: ProjectDomainZone[];
  external?: boolean;
  badge?: string;
}

export interface SideProject {
  id: string;
  title: string;
  domain: string;
  url: string;
  badge: string;
  excerpt: string;
  highlights: string[];
  tags: string[];
  zones: ProjectDomainZone[];
  accentColor: string;
}

export interface HotspotMeta {
  id: string;
  label: string;
  subtitle: string;
  kind: 'modal' | 'action';
  modalId?: ZoneId;
  hash?: string;
  cameraTarget: [number, number, number];
  avatarWaypoint?: [number, number, number];
  avatarFace?: [number, number, number];
  avatarCaption?: string;
  avatarSit?: boolean;
}

export const SIDE_PROJECTS: SideProject[] = [
  {
    id: 'clarus-healthcare',
    title: 'Clarus Healthcare',
    domain: 'clarusbio.uk',
    url: 'https://clarusbio.uk/',
    badge: 'Precision Oncology',
    excerpt:
      'Precision-oncology molecular reporting infrastructure and grounding layer turning raw molecular test results (such as NSCLC biomarker assays) into validated, computable HL7 FHIR reports for labs and AI agents.',
    highlights: [],
    tags: ['HL7 FHIR', 'Precision Oncology', 'Clinical Genomics', 'AI Agents'],
    zones: ['fhir', 'genomics'],
    accentColor: '#0f766e',
  },
  {
    id: 'visasnap',
    title: 'VisaSnap',
    domain: 'visasnap.net',
    url: 'https://visasnap.net/',
    badge: 'Document AI',
    excerpt:
      'AI-assisted independent visa document preparation platform offering tailored consular checklists, AI document auditing with AI companion (Snappy), and cover letter drafting.',
    highlights: [],
    tags: ['Document AI', 'LLM', 'Product', 'Web App'],
    zones: ['cv'],
    accentColor: '#b45309',
  },
];

export function classifyProjectZones(
  tags: string[],
  id: string
): ProjectDomainZone[] {
  const lower = tags.map((t) => t.toLowerCase());
  const zones = new Set<ProjectDomainZone>();

  if (
    lower.some(
      (t) =>
        t.includes('genomic') ||
        t.includes('tuberculosis') ||
        t.includes('dengue') ||
        t.includes('klebsiella') ||
        t.includes('sars-cov-2') ||
        t.includes('sequencing')
    )
  ) {
    zones.add('genomics');
  }
  if (lower.some((t) => t.includes('fhir'))) {
    zones.add('fhir');
  }
  if (
    lower.some(
      (t) =>
        t.includes('immunology') ||
        t.includes('scrna') ||
        t.includes('seurat')
    ) ||
    id.includes('phip-seq')
  ) {
    zones.add('immunology');
  }
  if (
    lower.some((t) => t.includes('microbiome') || t.includes('probiotics')) ||
    id.includes('bifidobacterium')
  ) {
    zones.add('microbiome');
  }
  if (
    lower.some(
      (t) =>
        t.includes('yolo') ||
        t.includes('ocr') ||
        t.includes('computer vision') ||
        t.includes('document ai')
    )
  ) {
    zones.add('cv');
  }

  if (zones.size === 0) {
    zones.add('genomics');
  }
  return Array.from(zones);
}

export const STUDIO_PROFILE = {
  name: 'Robin Dosan',
  role: 'Bioinformatician',
  tagline:
    'Building reproducible Nextflow pipelines, clinical HL7 FHIR genomics tooling, and applied AI products.',
  bio: 'I work at the intersection of human and pathogen genomics, computational immunology, reproducible Nextflow workflows, and healthcare interoperability. My pipelines bridge raw Illumina and Oxford Nanopore sequencing outputs with standardized HL7 FHIR Genomics resources ready for surveillance and clinical systems.',
  focusAreas: [
    {
      title: 'Pathogen & Viral Genomics',
      body: 'Drug resistance profiling, lineage typing, and outbreak phylogenetics across TB, Dengue, and K. pneumoniae.',
    },
    {
      title: 'Reproducible Workflows',
      body: 'End-to-end Nextflow and containerized pipelines designed for deterministic execution across local workstations, HPC clusters, and cloud runners.',
    },
    {
      title: 'Clinical Interoperability',
      body: 'Translating bioinformatics variant and typing calls into validated HL7 FHIR Genomics bundles.',
    },
  ],
  stackGroups: [
    {
      name: 'Workflows & Infrastructure',
      items: ['Nextflow', 'Docker', 'Singularity', 'Bash', 'Git', 'BigQuery', 'Cloud'],
    },
    {
      name: 'Genomics & Sequencing',
      items: [
        'Oxford Nanopore (ONT)',
        'Illumina',
        'Variant Calling',
        'Phylogenetics',
        'Metagenomics',
        'scRNA-seq (Seurat)',
        'PhIP-Seq',
      ],
    },
    {
      name: 'Clinical Interoperability',
      items: ['HL7 FHIR Genomics', 'LOINC / SNOMED'],
    },
    {
      name: 'Programming',
      items: ['Python', 'R', 'Julia', 'TensorFlow', 'OCR / Document AI'],
    },
  ],
};

export const CONTACT_LINKS = {
  email: 'dosanrobin@gmail.com',
  cal: 'https://cal.com/robind1/15min',
  calLink: 'robind1/15min',
  linkedin: 'https://www.linkedin.com/in/robin-dosan',
  github: 'https://github.com/robind1',
};

export const HOTSPOT_META: Record<string, HotspotMeta> = {
  work: {
    id: 'work',
    label: 'Workstation',
    subtitle: 'All projects',
    kind: 'modal',
    modalId: 'work',
    hash: '#work',
    cameraTarget: [4.2, 0.7, -3.8],
    avatarWaypoint: [4.2, 0, -2.35],
    avatarFace: [4.2, 0, -3.8],
    avatarCaption: 'Opening portfolio index...',
  },
  genomics: {
    id: 'genomics',
    label: 'Sequencing Pod',
    subtitle: 'Genomics & Nextflow pipelines',
    kind: 'modal',
    modalId: 'genomics',
    hash: '#genomics',
    cameraTarget: [-5.5, 1.1, -4.0],
    avatarWaypoint: [-4.1, 0, -2.5],
    avatarFace: [-5.55, 0, -4.15],
    avatarCaption: 'Inspecting ONT sequencing runs...',
  },
  ventures: {
    id: 'ventures',
    label: 'Ventures Lounge',
    subtitle: 'Clarus Healthcare & VisaSnap',
    kind: 'modal',
    modalId: 'ventures',
    hash: '#ventures',
    cameraTarget: [-4.7, 0.8, 1.8],
    avatarWaypoint: [-3.5, 0, 1.9],
    avatarFace: [-5.0, 0, 1.8],
    avatarCaption: 'Checking Clarus & VisaSnap...',
  },
  stack: {
    id: 'stack',
    label: 'Reference Library',
    subtitle: 'Tools & bioinformatics stack',
    kind: 'modal',
    modalId: 'stack',
    hash: '#stack',
    cameraTarget: [-1.6, 1.2, -4.6],
    avatarWaypoint: [-1.6, 0, -3.7],
    avatarFace: [-1.6, 0, -5.0],
    avatarCaption: 'Pulling workflow references...',
  },
  contact: {
    id: 'contact',
    label: 'Meeting Room',
    subtitle: 'Collaborate & connect',
    kind: 'modal',
    modalId: 'contact',
    hash: '#contact',
    cameraTarget: [4.4, 0.8, 2.0],
    avatarWaypoint: [2.8, 0, 2.0],
    avatarFace: [4.4, 0, 2.0],
    avatarCaption: 'Heading to the meeting table...',
  },
  about: {
    id: 'about',
    label: 'Robin Dosan',
    subtitle: 'Bio & background',
    kind: 'modal',
    modalId: 'about',
    hash: '#about',
    cameraTarget: [0, 0.9, 0.4],
  },
  sofa: {
    id: 'sofa',
    label: 'Lounge Sofa',
    subtitle: 'Ask Robin to take a seat',
    kind: 'action',
    cameraTarget: [0.3, 0.6, 4.1],
    avatarWaypoint: [0.3, 0, 3.85],
    avatarFace: [0.3, 0, 2.5],
    avatarCaption: 'Taking a short breather on the sofa.',
    avatarSit: true,
  },
  lamp: {
    id: 'lamp',
    label: 'Studio Floor Lamp',
    subtitle: 'Toggle warm lounge light',
    kind: 'action',
    cameraTarget: [1.9, 1.0, 4.2],
  },
  vinyl: {
    id: 'vinyl',
    label: 'Vinyl Turntable',
    subtitle: 'Toggle ambient studio audio',
    kind: 'action',
    cameraTarget: [-1.4, 0.7, 4.2],
    avatarWaypoint: [-1.4, 0, 3.35],
    avatarFace: [-1.4, 0, 4.3],
    avatarCaption: 'Spinning ambient studio lo-fi.',
  },
};
