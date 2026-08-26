export interface Branding {
  organizationName: string;
  website: string;
  email: string;
  mobile: string;
  slogan: string;
  colors: {
    primary: string;
    secondary: string;
  };
  logo: {
    title: string;
    favicon: string;
  };
  chatbot: {
    avatar: string;
    face: string;
  };
  socialMedia: {
    blog: string;
    linkedin: string;
    instagram: string;
    github: string;
    x: string;
    youtube: string;
  };
}

export const PRODUCT_NAME = 'CIDBot';

export const DEFAULT_BRANDING: Branding = {
  organizationName: PRODUCT_NAME,
  website: '',
  email: '',
  mobile: '',
  slogan: 'CI/CD assistant',
  colors: {
    primary: '#2f9e6e',
    secondary: '#1f6feb',
  },
  logo: {
    title: '',
    favicon: '',
  },
  chatbot: {
    avatar: '',
    face: '',
  },
  socialMedia: {
    blog: '',
    linkedin: '',
    instagram: '',
    github: '',
    x: '',
    youtube: '',
  },
};

const HEX_COLOR_PATTERN = /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_PATTERN.test(value);
}

function isBranding(value: unknown): value is Branding {
  if (!isRecord(value)) return false;

  const colors = value.colors;
  const logo = value.logo;
  const chatbot = value.chatbot;
  const socialMedia = value.socialMedia;

  return isNonEmptyString(value.organizationName)
    && isNonEmptyString(value.website)
    && isNonEmptyString(value.email)
    && isNonEmptyString(value.mobile)
    && isNonEmptyString(value.slogan)
    && isRecord(colors)
    && isHexColor(colors.primary)
    && isHexColor(colors.secondary)
    && isRecord(logo)
    && isNonEmptyString(logo.title)
    && isNonEmptyString(logo.favicon)
    && isRecord(chatbot)
    && isNonEmptyString(chatbot.avatar)
    && isNonEmptyString(chatbot.face)
    && isRecord(socialMedia)
    && isNonEmptyString(socialMedia.blog)
    && isNonEmptyString(socialMedia.linkedin)
    && isNonEmptyString(socialMedia.instagram)
    && isNonEmptyString(socialMedia.github)
    && isNonEmptyString(socialMedia.x)
    && isNonEmptyString(socialMedia.youtube);
}

export function parseBranding(payload: unknown): Branding {
  if (isRecord(payload) && isBranding(payload.brand)) {
    return payload.brand;
  }

  return DEFAULT_BRANDING;
}

export function getBrandingUrl(baseUrl = import.meta.env.BASE_URL): string {
  const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${normalizedBaseUrl}branding.json`;
}

export async function loadBranding(
  fetcher: typeof fetch = fetch,
  baseUrl = import.meta.env.BASE_URL,
): Promise<Branding> {
  try {
    const response = await fetcher(getBrandingUrl(baseUrl), { cache: 'no-store' });
    if (!response.ok) return DEFAULT_BRANDING;
    return parseBranding(await response.json());
  } catch {
    return DEFAULT_BRANDING;
  }
}

function getRelativeLuminance(hexColor: string): number {
  const normalizedColor = hexColor.slice(1);
  const colorChannels = normalizedColor.length === 3
    ? normalizedColor.split('').map((channel) => `${channel}${channel}`)
    : normalizedColor.match(/.{2}/g) ?? [];

  const linearChannels = colorChannels.map((channel) => {
    const normalizedChannel = Number.parseInt(channel, 16) / 255;
    return normalizedChannel <= 0.03928
      ? normalizedChannel / 12.92
      : ((normalizedChannel + 0.055) / 1.055) ** 2.4;
  });

  return (0.2126 * (linearChannels[0] ?? 0))
    + (0.7152 * (linearChannels[1] ?? 0))
    + (0.0722 * (linearChannels[2] ?? 0));
}

function getReadableTextColor(backgroundColor: string): string {
  return getRelativeLuminance(backgroundColor) > 0.45 ? '#111827' : '#ffffff';
}

export function applyBrandingToDocument(branding: Branding): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  root.style.setProperty('--accent', branding.colors.primary);
  root.style.setProperty('--accent-foreground', getReadableTextColor(branding.colors.primary));
  root.style.setProperty('--user', branding.colors.secondary);
  root.style.setProperty('--user-foreground', getReadableTextColor(branding.colors.secondary));
  document.title = `${branding.organizationName} | ${PRODUCT_NAME} | ${branding.slogan}`;

  const existingFavicon = document.head.querySelector<HTMLLinkElement>('link[data-branding-favicon]');
  if (!branding.logo.favicon) {
    existingFavicon?.remove();
    return;
  }

  const favicon = existingFavicon ?? document.createElement('link');
  favicon.rel = 'icon';
  favicon.dataset.brandingFavicon = 'true';
  favicon.href = branding.logo.favicon;
  if (!existingFavicon) document.head.appendChild(favicon);
}