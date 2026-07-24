import type { GithubProfile } from './github-profile';

/**
 * Injection token. An interface has no runtime value, so Nest cannot use it as
 * a DI key — this symbol is what the module binds an adapter to.
 */
export const GITHUB_PROFILE_REPOSITORY = Symbol('GithubProfileRepository');

/**
 * Outbound port. The application layer depends on this contract only.
 *
 * Implementations must translate transport failures into domain errors
 * (ProfileNotFoundError, ProfileProviderRateLimitedError,
 * ProfileProviderUnavailableError) — never leak HTTP concepts upward.
 */
export interface GithubProfileRepository {
  findByUsername(username: string): Promise<GithubProfile>;
}
