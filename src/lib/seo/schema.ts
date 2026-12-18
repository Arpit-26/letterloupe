import type {
  BreadcrumbList,
  ContactPage,
  Dataset,
  FAQPage,
  Graph,
  Organization,
  Thing,
  WebApplication,
  WebPage,
  WebSite,
} from 'schema-dts';
import { buildAbsoluteUrl, SITE, SITE_NAME } from '../site';
import { LAUNCH_DATE, SAME_AS } from '../../data/site';

export { buildAbsoluteUrl, SITE, SITE as SITE_URL, SITE_NAME };

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface DatasetDistributionItem {
  name: string;
  contentPath: string;
  encodingFormat: string;
  license?: string;
}

export interface DatasetSchemaOptions {
  name: string;
  description: string;
  dateModified: string;
  licenses: string[];
  distributions: DatasetDistributionItem[];
}

export interface PageSchemaOptions {
  canonicalUrl: string;
  title: string;
  description: string;
  pageKind?: 'tool' | 'webpage' | 'contact';
  toolName?: string;
  breadcrumbs?: BreadcrumbItem[];
  faqs?: FaqEntry[];
  dataset?: DatasetSchemaOptions;
}

export function buildPageJsonLd(opts: PageSchemaOptions): Graph {
  const orgNode: Organization = {
    '@type': 'Organization',
    '@id': `${SITE}/#organization`,
    name: SITE_NAME,
    url: `${SITE}/`,
    foundingDate: LAUNCH_DATE,
    ...(SAME_AS.length > 0 ? { sameAs: SAME_AS } : {}),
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

  if (opts.dataset) {
    const datasetNode: Dataset = {
      '@type': 'Dataset',
      '@id': `${opts.canonicalUrl}#dataset`,
      name: opts.dataset.name,
      description: opts.dataset.description,
      url: opts.canonicalUrl,
      dateModified: opts.dataset.dateModified,
      isAccessibleForFree: true,
      creator: {
        '@id': `${SITE}/#organization`,
      },
      license: opts.dataset.licenses,
      distribution: opts.dataset.distributions.map((dist) => ({
        '@type': 'DataDownload',
        name: dist.name,
        contentUrl: buildAbsoluteUrl(dist.contentPath),
        encodingFormat: dist.encodingFormat,
        ...(dist.license ? { license: dist.license } : {}),
      })),
    };
    graphNodes.push(datasetNode);
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graphNodes,
  };
}

export function serializeJsonLd(graph: Graph): string {
  return JSON.stringify(graph).replace(/</g, '\\u003c');
}
