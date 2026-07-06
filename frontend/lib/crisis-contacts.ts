import type { ContactOrganization, CrisisContacts } from './types';

const BASE_ORGS: ContactOrganization[] = [
  {
    name: 'OCHA — UN Office for the Coordination of Humanitarian Affairs',
    type: 'UN_AGENCY', role: 'Overall humanitarian coordination',
    website: 'https://www.unocha.org', email: 'ochagva@un.org', phone: null,
    donateUrl: 'https://cerf.un.org/donate',
    relevance: 'OCHA coordinates the global humanitarian response — always the first UN point of contact.',
  },
  {
    name: 'IFRC — International Federation of Red Cross and Red Crescent Societies',
    type: 'NATIONAL_SOCIETY', role: 'Primary first responder via national society',
    website: 'https://www.ifrc.org', email: 'secretariat@ifrc.org', phone: '+41 22 730 4222',
    donateUrl: 'https://www.ifrc.org/donate',
    relevance: 'IFRC coordinates national Red Cross/Red Crescent societies present in virtually every country.',
  },
];

const TYPE_ORG: Record<string, ContactOrganization> = {
  DISEASE_OUTBREAK: {
    name: 'WHO — World Health Organization', type: 'UN_AGENCY', role: 'Health Cluster Lead',
    website: 'https://www.who.int', email: 'inf@who.int', phone: '+41 22 791 2111',
    donateUrl: 'https://www.who.int/emergencies/donate',
    relevance: 'WHO leads the health cluster and coordinates medical response.',
  },
  FAMINE: {
    name: 'WFP — World Food Programme', type: 'UN_AGENCY', role: 'Food Security Cluster Lead',
    website: 'https://www.wfp.org', email: null, phone: null,
    donateUrl: 'https://www.wfp.org/donate',
    relevance: 'WFP is the primary organization for famine and food security response.',
  },
  WAR: {
    name: 'UNHCR — UN Refugee Agency', type: 'UN_AGENCY', role: 'Protection Cluster Lead',
    website: 'https://www.unhcr.org', email: 'unhcrwashington@unhcr.org', phone: null,
    donateUrl: 'https://donate.unhcr.org',
    relevance: 'UNHCR leads protection for displaced populations in conflict situations.',
  },
  NATURAL_DISASTER: {
    name: 'UNICEF', type: 'UN_AGENCY', role: 'Child Protection & WASH Cluster',
    website: 'https://www.unicef.org', email: null, phone: null,
    donateUrl: 'https://www.unicef.org/donate',
    relevance: 'UNICEF leads child protection and WASH clusters in natural disaster response.',
  },
};

export function buildFallback(crisisType: string | null): CrisisContacts {
  const extra = crisisType ? (TYPE_ORG[crisisType] ?? TYPE_ORG.NATURAL_DISASTER) : TYPE_ORG.NATURAL_DISASTER;
  return {
    organizations: [...BASE_ORGS, extra],
    coordinationNote: 'These organizations are always active in global humanitarian response. Contact OCHA first to understand the coordination structure for this specific event.',
    aiPowered: false,
  };
}
