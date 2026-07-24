import { ConfigService } from '@nestjs/config';
import { GithubApiProfileRepository } from './github-api-profile.repository';
import {
  ProfileNotFoundError,
  ProfileProviderRateLimitedError,
  ProfileProviderUnavailableError,
} from '../domain/github-profile.errors';

/** Trimmed-down copy of a real api.github.com/users/:username payload. */
const githubApiPayload = {
  login: 'danielbanariba',
  id: 69573860,
  avatar_url: 'https://avatars.githubusercontent.com/u/69573860?v=4',
  html_url: 'https://github.com/danielbanariba',
  name: 'Daniel Barrientos Anariba',
  company: 'Grupo Farinter',
  blog: 'https://danielbanariba.dev',
  location: 'Honduras',
  email: null,
  bio: 'Software Engineer',
  twitter_username: null,
  public_repos: 31,
  public_gists: 1,
  followers: 11,
  following: 14,
  created_at: '2020-08-12T07:22:00Z',
  updated_at: '2026-07-16T20:07:41Z',
  node_id: 'MDQ6VXNlcjY5NTczODYw',
  gravatar_id: '',
};

const jsonResponse = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });

const buildRepository = (env: Record<string, string> = {}) => {
  const config = new ConfigService({
    GITHUB_API_URL: 'https://api.github.com',
    GITHUB_TIMEOUT_MS: '5000',
    ...env,
  });
  return new GithubApiProfileRepository(config);
};

describe('GithubApiProfileRepository', () => {
  let fetchSpy: jest.SpiedFunction<typeof globalThis.fetch>;

  beforeEach(() => {
    fetchSpy = jest.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('request construction', () => {
    it('calls the GitHub users endpoint with the required headers', async () => {
      fetchSpy.mockResolvedValue(jsonResponse(githubApiPayload));

      await buildRepository().findByUsername('danielbanariba');

      const [url, init] = fetchSpy.mock.calls[0];
      expect(url).toBe('https://api.github.com/users/danielbanariba');

      const headers = new Headers(init?.headers);
      // GitHub rejects requests without a User-Agent with a 403.
      expect(headers.get('user-agent')).toBeTruthy();
      expect(headers.get('accept')).toBe('application/vnd.github+json');
      expect(init?.signal).toBeInstanceOf(AbortSignal);
    });

    it('sends an Authorization header only when a token is configured', async () => {
      fetchSpy.mockResolvedValue(jsonResponse(githubApiPayload));

      await buildRepository().findByUsername('danielbanariba');
      expect(
        new Headers(fetchSpy.mock.calls[0][1]?.headers).get('authorization'),
      ).toBeNull();

      fetchSpy.mockResolvedValue(jsonResponse(githubApiPayload));
      await buildRepository({ GITHUB_TOKEN: 'ghp_secret' }).findByUsername(
        'danielbanariba',
      );
      expect(
        new Headers(fetchSpy.mock.calls[1][1]?.headers).get('authorization'),
      ).toBe('Bearer ghp_secret');
    });

    it('percent-encodes the username so it cannot escape the path', async () => {
      fetchSpy.mockResolvedValue(jsonResponse(githubApiPayload));

      await buildRepository().findByUsername('../orgs/github');

      expect(fetchSpy.mock.calls[0][0]).toBe(
        'https://api.github.com/users/..%2Forgs%2Fgithub',
      );
    });
  });

  describe('mapping', () => {
    it('maps the payload onto the domain entity', async () => {
      fetchSpy.mockResolvedValue(jsonResponse(githubApiPayload));

      const profile = await buildRepository().findByUsername('danielbanariba');

      expect(profile).toEqual({
        username: 'danielbanariba',
        name: 'Daniel Barrientos Anariba',
        bio: 'Software Engineer',
        avatarUrl: 'https://avatars.githubusercontent.com/u/69573860?v=4',
        profileUrl: 'https://github.com/danielbanariba',
        company: 'Grupo Farinter',
        location: 'Honduras',
        blog: 'https://danielbanariba.dev',
        twitterUsername: null,
        publicRepos: 31,
        publicGists: 1,
        followers: 11,
        following: 14,
        createdAt: '2020-08-12T07:22:00Z',
        updatedAt: '2026-07-16T20:07:41Z',
      });
    });

    it('normalizes GitHub empty strings to null', async () => {
      fetchSpy.mockResolvedValue(
        jsonResponse({ ...githubApiPayload, blog: '', company: '', bio: '' }),
      );

      const profile = await buildRepository().findByUsername('danielbanariba');

      expect(profile.blog).toBeNull();
      expect(profile.company).toBeNull();
      expect(profile.bio).toBeNull();
    });

    it('does not leak provider-only fields', async () => {
      fetchSpy.mockResolvedValue(jsonResponse(githubApiPayload));

      const profile = await buildRepository().findByUsername('danielbanariba');

      expect(profile).not.toHaveProperty('node_id');
      expect(profile).not.toHaveProperty('gravatar_id');
      expect(profile).not.toHaveProperty('id');
    });
  });

  describe('failure translation', () => {
    it('turns a 404 into ProfileNotFoundError', async () => {
      fetchSpy.mockResolvedValue(jsonResponse({ message: 'Not Found' }, 404));

      await expect(
        buildRepository().findByUsername('ghost-user-404'),
      ).rejects.toBeInstanceOf(ProfileNotFoundError);
    });

    it('turns an exhausted rate limit into ProfileProviderRateLimitedError', async () => {
      fetchSpy.mockResolvedValue(
        jsonResponse({ message: 'API rate limit exceeded' }, 403, {
          'x-ratelimit-remaining': '0',
        }),
      );

      await expect(
        buildRepository().findByUsername('danielbanariba'),
      ).rejects.toBeInstanceOf(ProfileProviderRateLimitedError);
    });

    it('turns a 429 into ProfileProviderRateLimitedError', async () => {
      fetchSpy.mockResolvedValue(jsonResponse({}, 429));

      await expect(
        buildRepository().findByUsername('danielbanariba'),
      ).rejects.toBeInstanceOf(ProfileProviderRateLimitedError);
    });

    it('turns a 5xx into ProfileProviderUnavailableError', async () => {
      fetchSpy.mockResolvedValue(jsonResponse({}, 503));

      await expect(
        buildRepository().findByUsername('danielbanariba'),
      ).rejects.toBeInstanceOf(ProfileProviderUnavailableError);
    });

    it('turns a network failure into ProfileProviderUnavailableError', async () => {
      fetchSpy.mockRejectedValue(new TypeError('fetch failed'));

      await expect(
        buildRepository().findByUsername('danielbanariba'),
      ).rejects.toBeInstanceOf(ProfileProviderUnavailableError);
    });

    it('turns a timeout into ProfileProviderUnavailableError', async () => {
      fetchSpy.mockRejectedValue(
        Object.assign(new Error('The operation was aborted'), {
          name: 'TimeoutError',
        }),
      );

      await expect(
        buildRepository().findByUsername('danielbanariba'),
      ).rejects.toBeInstanceOf(ProfileProviderUnavailableError);
    });
  });
});
