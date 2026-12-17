import type {
  BreadcrumbList,
  FAQPage,
  Graph,
  Organization,
  Thing,
  WebApplication,
  WebPage,
  WebSite,
} from 'schema-dts';

export const SITE_URL = 'https://letterlens.netlify.app';
export const SITE_NAME = 'LetterLens';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface PageSchemaOptions {
  canonicalUrl: string;
  title: string;
  description: string;
  pageKind?: 'tool' | 'webpage';
  toolName?: string;
  breadcrumbs?: BreadcrumbItem[];
  faqs?: FaqEntry[];
}

export function buildAbsoluteUrl(pathname: string): string {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return new URL(normalized, SITE_URL).href;
}

export function buildPageJsonLd(opts: PageSchemaOptions): Graph {
  const orgNode: Organization = {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/icons/icon-512.png`,
      width: '512',
      height: '512',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: 'hello@letterlens.app',
      url: `${SITE_URL}/contact/`,
    },
  };

  const websiteNode: WebSite = {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    description:
      'Free, phone-first English word helper and letter unscrambler powered by the public-domain ENABLE word list.',
    inLanguage: 'en-US',
    publisher: {
      '@id': `${SITE_URL}/#organization`,
    },
  };

  const graphNodes: Thing[] = [orgNode, websiteNode];

  if (opts.pageKind === 'tool') {
    const appNode: WebApplication = {
      '@type': 'WebApplication',
      '@id': `${opts.canonicalUrl}#app`,
      name: opts.toolName ?? opts.title,
      url: opts.canonicalUrl,
      description: opts.description,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires a modern web browser with JavaScript enabled',
      inLanguage: 'en-US',
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      publisher: {
        '@id': `${SITE_URL}/#organization`,
      },
    };
    graphNodes.push(appNode);
  } else {
    const pageNode: WebPage = {
      '@type': 'WebPage',
      '@id': `${opts.canonicalUrl}#webpage`,
      url: opts.canonicalUrl,
      name: opts.title,
      description: opts.description,
      inLanguage: 'en-US',
      isPartOf: {
        '@id': `${SITE_URL}/#website`,
      },
    };
    graphNodes.push(pageNode);
  }

  if (opts.breadcrumbs && opts.breadcrumbs.length > 0) {
    const breadcrumbNode: BreadcrumbList = {
      '@type': 'BreadcrumbList',
      '@id': `${opts.canonicalUrl}#breadcrumb`,
      itemListElement: opts.breadcrumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: buildAbsoluteUrl(crumb.path),
      })),
    };
    graphNodes.push(breadcrumbNode);
  }

  if (opts.faqs && opts.faqs.length > 0) {
    const faqNode: FAQPage = {
      '@type': 'FAQPage',
      '@id': `${opts.canonicalUrl}#faq`,
      mainEntity: opts.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    };
    graphNodes.push(faqNode);
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graphNodes,
  };
}

export function serializeJsonLd(graph: Graph): string {
  return JSON.stringify(graph).replace(/</g, '\\u003c');
}
