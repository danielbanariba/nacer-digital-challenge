/**
 * The single place the frontend talks to the backend.
 *
 * It calls OUR NestJS endpoint — never api.github.com. That is a requirement
 * of the brief and the correct boundary: the API owns provider details, tokens
 * and response shape, so this file only knows one URL.
 */

/** Mirrors the response contract of GET /user/:username. */
export interface GithubProfile {
  username: string;
  name: string | null;
  bio: string | null;
  avatarUrl: string;
  profileUrl: string;
  company: string | null;
  location: string | null;
  blog: string | null;
  twitterUsername: string | null;
  publicRepos: number;
  publicGists: number;
  followers: number;
  following: number;
  createdAt: string;
  updatedAt: string;
}

export class ProfileUnavailableError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ProfileUnavailableError';
  }
}

export const apiBaseUrl = (): string =>
  process.env.API_BASE_URL ?? 'http://localhost:3001';

export const profileUsername = (): string =>
  process.env.GITHUB_USERNAME ?? 'danielbanariba';

/** The endpoint path, shown in the UI so the data's origin is visible. */
export const profileEndpoint = (): string => `/user/${profileUsername()}`;

export async function fetchGithubProfile(): Promise<GithubProfile> {
  const response = await fetch(`${apiBaseUrl()}${profileEndpoint()}`, {
    // Next.js 16 does not cache fetch by default — caching is opt-in.
    // A profile changes rarely, so 5 minutes of staleness is a good trade.
    cache: 'force-cache',
    next: { revalidate: 300 },
  });

  // fetch does not throw on 4xx/5xx. Check explicitly.
  if (!response.ok) {
    throw new ProfileUnavailableError(
      response.status,
      response.status === 404
        ? `No GitHub profile found for "${profileUsername()}".`
        : `The profile service responded with ${response.status}.`,
    );
  }

  return (await response.json()) as GithubProfile;
}
