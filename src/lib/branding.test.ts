import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyBrandingToDocument,
  DEFAULT_BRANDING,
  getBrandingUrl,
  loadBranding,
  parseBranding,
  type Branding,
} from './branding';

interface BrandingDocument {
  brand: Branding;
}

const projectRoot = process.cwd();
const brandingDocument = JSON.parse(
  readFileSync(resolve(projectRoot, 'public/branding.json'), 'utf8'),
) as BrandingDocument;

describe('branding configuration', () => {
  beforeEach(() => {
    document.head.replaceChildren();
    document.documentElement.removeAttribute('style');
    document.title = '';
  });

  it('keeps the checked-in branding document complete and parseable', () => {
    expect(parseBranding(brandingDocument)).toEqual(brandingDocument.brand);
    expect(brandingDocument.brand).toMatchObject({
      organizationName: 'DHINESHKUMAR',
      website: 'https://hereandnowai.com',
      email: 'info@hereandnowai.com',
      mobile: '+91 996 296 1000',
      slogan: 'AI is Good',
      colors: {
        primary: '#FFDF00',
        secondary: '#004040',
      },
      logo: {
        title: 'https://raw.githubusercontent.com/hereandnowai/images/refs/heads/main/logos/logo-of-here-and-now-ai.png',
        favicon: 'https://raw.githubusercontent.com/hereandnowai/images/refs/heads/main/logos/favicon-logo-with-name.png',
      },
      chatbot: {
        avatar: 'https://raw.githubusercontent.com/hereandnowai/images/refs/heads/main/logos/caramel.jpeg',
        face: 'https://raw.githubusercontent.com/hereandnowai/images/refs/heads/main/logos/caramel-face.jpeg',
      },
    });
    expect(Object.keys(brandingDocument.brand.socialMedia)).toEqual([
      'blog',
      'linkedin',
      'instagram',
      'github',
      'x',
      'youtube',
    ]);
  });

  it('resolves the public branding asset under local and Pages base paths', () => {
    expect(getBrandingUrl('/')).toBe('/branding.json');
    expect(getBrandingUrl('/cicd-chatbot-react-gemma/')).toBe(
      '/cicd-chatbot-react-gemma/branding.json',
    );
    expect(getBrandingUrl('/cicd-chatbot-react-gemma')).toBe(
      '/cicd-chatbot-react-gemma/branding.json',
    );
  });

  it('loads valid branding and falls back for unavailable or invalid data', async () => {
    const validFetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => brandingDocument,
    } as Response);

    await expect(loadBranding(validFetcher, '/cicd-chatbot-react-gemma/')).resolves.toEqual(
      brandingDocument.brand,
    );
    expect(validFetcher).toHaveBeenCalledWith(
      '/cicd-chatbot-react-gemma/branding.json',
      { cache: 'no-store' },
    );

    const failedFetcher = vi.fn().mockRejectedValue(new Error('network unavailable'));
    await expect(loadBranding(failedFetcher)).resolves.toBe(DEFAULT_BRANDING);

    const invalidFetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ brand: { organizationName: 'Incomplete' } }),
    } as Response);
    await expect(loadBranding(invalidFetcher)).resolves.toBe(DEFAULT_BRANDING);
  });

  it('applies metadata and contrast-safe theme variables from the configured colors', () => {
    applyBrandingToDocument(brandingDocument.brand);

    expect(document.title).toBe('DHINESHKUMAR | CIDBot | AI is Good');
    expect(document.querySelector('link[data-branding-favicon]')).toHaveAttribute(
      'href',
      brandingDocument.brand.logo.favicon,
    );
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe('#FFDF00');
    expect(document.documentElement.style.getPropertyValue('--accent-foreground')).toBe('#111827');
    expect(document.documentElement.style.getPropertyValue('--user')).toBe('#004040');
    expect(document.documentElement.style.getPropertyValue('--user-foreground')).toBe('#ffffff');
  });
});