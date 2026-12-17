import type {
  BreadcrumbList,
  ContactPage,
  FAQPage,
  Graph,
  Organization,
  Thing,
  WebApplication,
  WebPage,
  WebSite,
} from 'schema-dts';
import { buildAbsoluteUrl, SITE, SITE_NAME } from '../site';

export { buildAbsoluteUrl, SITE, SITE as SITE_URL, SITE_NAME };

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
  pageKind?: 'tool' | 'webpage' | 'contact';
  toolName?: string;
  breadcrumbs?: BreadcrumbItem[];
  faqs?: FaqEntry[];
}

export function buildPageJsonLd(opts: PageSchemaOptions): Graph {
  const orgNode: Organization = {
    '@type': 'Organization',
    '@id': `${SITE}/#organization`,
    name: SITE_NAME,
    url: `${SITE}/`,
    logo: {
      '@type': 'ImageObject',
      url: buildAbsoluteUrl('/icons/icon-512.png'),
      width: '512',
      height: '512',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      url: buildAbsoluteUrl('/contact/'),
    },
  };

  const websiteNode: WebSite = {
    '@type': 'WebSite',
    '@id': `${SITE}/#website`,
    name: SITE_NAME,
    url: `${SITE}/`,
    description:
      'Free, phone-first English word helper and letter unscrambler powered by the public-domain ENABLE word list.',
    inLanguage: 'en-US',
    publisher: {
      '@id': `${SITE}/#organization`,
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
        '@id': `${SITE}/#organization`,
      },
    };
    graphNodes.push(appNode);
  } else if (opts.pageKind === 'contact') {
    const contactNode: ContactPage = {
      '@type': 'ContactPage',
      '@id': `${opts.canonicalUrl}#webpage`,
      url: opts.canonicalUrl,
      name: opts.title,
      description: opts.description,
      inLanguage: 'en-US',
      isPartOf: {
        '@id': `${SITE}/#website`,
      },
    };
    graphNodes.push(contactNode);
  } else {
    const pageNode: WebPage = {
      '@type': 'WebPage',
      '@id': `${opts.canonicalUrl}#webpage`,
      url: opts.canonicalUrl,
      name: opts.title,
      description: opts.description,
      inLanguage: 'en-US',
      isPartOf: {
        '@id': `${SITE}/#website`,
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
