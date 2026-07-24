import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { GithubProfile } from '../domain/github-profile';
import type { GithubProfileRepository } from '../domain/github-profile.repository';
import {
  ProfileNotFoundError,
  ProfileProviderRateLimitedError,
  ProfileProviderUnavailableError,
} from '../domain/github-profile.errors';

/** Only the fields we actually consume from the GitHub users payload. */
interface GithubUserPayload {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  html_url: string;
  company: string | null;
  location: string | null;
  blog: string | null;
  twitter_username: string | null;
  public_repos: number;
  public_gists: number;
  followers: number;
  following: number;
  created_at: string;
  updated_at: string;
}

/** GitHub returns "" rather than null for several optional text fields. */
const nullifyEmpty = (value: string | null | undefined): string | null =>
  value === null || value === undefined || value.trim() === '' ? null : value;

/**
 * Adapter for the public GitHub REST API.
 *
 * This is the ONLY file in the codebase that knows GitHub's payload shape,
 * its status-code semantics, or its rate-limit headers.
 */
@Injectable()
export class GithubApiProfileRepository implements GithubProfileRepository {
  private readonly logger = new Logger(GithubApiProfileRepository.name);
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly token?: string;

  constructor(private readonly config: ConfigService) {
    this.baseUrl =
      this.config.get<string>('GITHUB_API_URL') ?? 'https://api.github.com';
    this.timeoutMs = Number(
      this.config.get<string>('GITHUB_TIMEOUT_MS') ?? '8000',
    );
    this.token = this.config.get<string>('GITHUB_TOKEN');
  }

  async findByUsername(username: string): Promise<GithubProfile> {
    // Encoded even though the controller already validates the format:
    // the adapter must be safe on its own, whoever calls it.
    const url = `${this.baseUrl}/users/${encodeURIComponent(username)}`;

    const response = await this.request(url, username);

    if (!response.ok) {
      throw this.translateFailure(response, username);
    }

    return this.toDomain((await response.json()) as GithubUserPayload);
  }

  private async request(url: string, username: string): Promise<Response> {
    try {
      return await fetch(url, {
        headers: {
          // GitHub answers 403 to requests without a User-Agent.
          'User-Agent': 'nacer-digital-github-profile',
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          // Unauthenticated: 60 req/h per IP. With a token: 5000 req/h.
          ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
        },
        // Without this a hung upstream would hold the serverless function open
        // until the platform kills it.
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'unknown error';
      this.logger.error(`GitHub request failed for "${username}": ${reason}`);
      throw new ProfileProviderUnavailableError(reason);
    }
  }

  private translateFailure(response: Response, username: string): Error {
    if (response.status === 404) {
      return new ProfileNotFoundError(username);
    }

    // GitHub signals an exhausted quota as 403 with remaining=0, and as 429
    // for secondary (abuse) limits.
    const rateLimitExhausted =
      response.status === 429 ||
      (response.status === 403 &&
        response.headers.get('x-ratelimit-remaining') === '0');

    if (rateLimitExhausted) {
      const resetAt = Number(response.headers.get('x-ratelimit-reset'));
      const retryAfterSeconds = Number.isFinite(resetAt)
        ? Math.max(0, resetAt - Math.floor(Date.now() / 1000))
        : undefined;

      this.logger.warn(`GitHub rate limit hit while fetching "${username}"`);
      return new ProfileProviderRateLimitedError(retryAfterSeconds);
    }

    this.logger.error(
      `GitHub responded ${response.status} for "${username}"`,
    );
    return new ProfileProviderUnavailableError(
      `upstream responded with status ${response.status}`,
    );
  }

  private toDomain(payload: GithubUserPayload): GithubProfile {
    return {
      username: payload.login,
      name: nullifyEmpty(payload.name),
      bio: nullifyEmpty(payload.bio),
      avatarUrl: payload.avatar_url,
      profileUrl: payload.html_url,
      company: nullifyEmpty(payload.company),
      location: nullifyEmpty(payload.location),
      blog: nullifyEmpty(payload.blog),
      twitterUsername: nullifyEmpty(payload.twitter_username),
      publicRepos: payload.public_repos,
      publicGists: payload.public_gists,
      followers: payload.followers,
      following: payload.following,
      createdAt: payload.created_at,
      updatedAt: payload.updated_at,
    };
  }
}
