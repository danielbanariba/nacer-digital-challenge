/**
 * Domain errors. Framework-free on purpose — the application layer throws
 * these, and a single presentation-layer filter maps them to HTTP status
 * codes. Nothing below `presentation/` knows what an HTTP status is.
 */

export class ProfileNotFoundError extends Error {
  constructor(readonly username: string) {
    super(`GitHub profile "${username}" was not found`);
    this.name = 'ProfileNotFoundError';
  }
}

export class ProfileProviderRateLimitedError extends Error {
  constructor(readonly retryAfterSeconds?: number) {
    super('The GitHub API rate limit has been exceeded');
    this.name = 'ProfileProviderRateLimitedError';
  }
}

export class ProfileProviderUnavailableError extends Error {
  constructor(readonly reason: string) {
    super(`The GitHub API is unavailable: ${reason}`);
    this.name = 'ProfileProviderUnavailableError';
  }
}
