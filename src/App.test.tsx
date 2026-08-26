import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { type Branding } from './lib/branding';
import { askGemma } from './lib/gemma';

vi.mock('./lib/gemma', () => ({
  activeModel: 'gemma-test-model',
  askGemma: vi.fn(),
}));

interface BrandingDocument {
  brand: Branding;
}

const brandingDocument = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/branding.json'), 'utf8'),
) as BrandingDocument;
const configuredBranding = brandingDocument.brand;
const mockedAskGemma = vi.mocked(askGemma);

describe('App branding and chat surfaces', () => {
  beforeEach(() => {
    document.head.replaceChildren();
    document.documentElement.removeAttribute('style');
    document.title = '';
    mockedAskGemma.mockReset();
    mockedAskGemma.mockResolvedValue('Model response');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => brandingDocument,
    } as Response));
  });

  it('loads configured branding into the header and browser metadata', async () => {
    render(<App />);

    expect(await screen.findByAltText('DHINESHKUMAR logo')).toBeInTheDocument();
    expect(screen.getByText(
      'DHINESHKUMAR | AI is Good | A CI/CD assistant powered by gemma-test-model',
    )).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('DHINESHKUMAR | CIDBot | AI is Good'));
    expect(document.querySelector('link[data-branding-favicon]')).toHaveAttribute(
      'href',
      configuredBranding.logo.favicon,
    );
    expect(fetch).toHaveBeenCalledWith('/branding.json', { cache: 'no-store' });
  });

  it('keeps a usable fallback shell when branding cannot be loaded', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network unavailable')));

    render(<App />);

    expect(await screen.findByRole('img', { name: 'CIDBot logo' })).toHaveTextContent('HN');
    expect(screen.getByText(
      'CIDBot | CI/CD assistant | A CI/CD assistant powered by gemma-test-model',
    )).toBeInTheDocument();
  });

  it('uses the chatbot face, handles image failure, and preserves send/reset behavior', async () => {
    let resolveResponse: (response: string) => void = () => undefined;
    mockedAskGemma.mockImplementation(() => new Promise((resolvePromise) => {
      resolveResponse = resolvePromise;
    }));

    render(<App />);
    await screen.findByAltText('DHINESHKUMAR logo');

    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'Show a safe deployment workflow' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);

    expect(screen.getByText('Show a safe deployment workflow')).toBeInTheDocument();
    expect(await screen.findByRole('status', { name: 'CIDBot is typing' })).toBeInTheDocument();

    const chatbotImage = screen.getByAltText('DHINESHKUMAR chatbot');
    expect(chatbotImage).toHaveAttribute('src', configuredBranding.chatbot.face);
    fireEvent.error(chatbotImage);
    expect(screen.getByRole('img', { name: 'DHINESHKUMAR chatbot' })).toHaveTextContent('CB');

    resolveResponse('Model response');
    expect(await screen.findByText('Model response')).toBeInTheDocument();
    expect(screen.getByAltText('DHINESHKUMAR chatbot')).toHaveAttribute(
      'src',
      configuredBranding.chatbot.face,
    );

    fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
    expect(screen.queryByText('Model response')).not.toBeInTheDocument();
    expect(screen.getByText('Ask me anything about building, testing, and shipping software.'))
      .toBeInTheDocument();
  });
});