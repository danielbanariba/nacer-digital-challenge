import { Inject, Injectable } from '@nestjs/common';
import type { GithubProfile } from '../domain/github-profile';
import {
  GITHUB_PROFILE_REPOSITORY,
  type GithubProfileRepository,
} from '../domain/github-profile.repository';

/**
 * Retrieves a GitHub profile.
 *
 * Depends on the port only — it has no idea whether the data comes from the
 * GitHub REST API, a cache, or a fixture. That is the whole point.
 */
@Injectable()
export class GetGithubProfileUseCase {
  constructor(
    @Inject(GITHUB_PROFILE_REPOSITORY)
    private readonly repository: GithubProfileRepository,
  ) {}

  execute(username: string): Promise<GithubProfile> {
    // GitHub usernames are case-insensitive; normalizing here keeps the
    // downstream cache key stable regardless of how the caller typed it.
    return this.repository.findByUsername(username.trim().toLowerCase());
  }
}
