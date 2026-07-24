import { Test } from '@nestjs/testing';
import { GetGithubProfileUseCase } from './get-github-profile.use-case';
import {
  GITHUB_PROFILE_REPOSITORY,
  type GithubProfileRepository,
} from '../domain/github-profile.repository';
import type { GithubProfile } from '../domain/github-profile';
import {
  ProfileNotFoundError,
  ProfileProviderUnavailableError,
} from '../domain/github-profile.errors';

const aProfile = (overrides: Partial<GithubProfile> = {}): GithubProfile => ({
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
  ...overrides,
});

/**
 * In-memory fake instead of a jest mock: the compiler checks it against the
 * port, so changing the interface breaks this file loudly at build time.
 */
class InMemoryGithubProfileRepository implements GithubProfileRepository {
  readonly receivedUsernames: string[] = [];

  constructor(
    private readonly profiles: Map<string, GithubProfile> = new Map(),
    private readonly failure?: Error,
  ) {}

  findByUsername(username: string): Promise<GithubProfile> {
    this.receivedUsernames.push(username);

    if (this.failure) return Promise.reject(this.failure);

    const profile = this.profiles.get(username.toLowerCase());
    if (!profile) return Promise.reject(new ProfileNotFoundError(username));

    return Promise.resolve(profile);
  }
}

const buildUseCase = async (repository: GithubProfileRepository) => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      GetGithubProfileUseCase,
      { provide: GITHUB_PROFILE_REPOSITORY, useValue: repository },
    ],
  }).compile();

  return moduleRef.get(GetGithubProfileUseCase);
};

describe('GetGithubProfileUseCase', () => {
  it('returns the profile for an existing username', async () => {
    const profile = aProfile();
    const repository = new InMemoryGithubProfileRepository(
      new Map([['danielbanariba', profile]]),
    );
    const useCase = await buildUseCase(repository);

    await expect(useCase.execute('danielbanariba')).resolves.toEqual(profile);
  });

  it('normalizes the username before reaching the repository', async () => {
    const repository = new InMemoryGithubProfileRepository(
      new Map([['danielbanariba', aProfile()]]),
    );
    const useCase = await buildUseCase(repository);

    await useCase.execute('  DanielBAnariba  ');

    expect(repository.receivedUsernames).toEqual(['danielbanariba']);
  });

  it('propagates ProfileNotFoundError for an unknown username', async () => {
    const repository = new InMemoryGithubProfileRepository();
    const useCase = await buildUseCase(repository);

    await expect(useCase.execute('does-not-exist')).rejects.toBeInstanceOf(
      ProfileNotFoundError,
    );
  });

  it('propagates provider failures untouched', async () => {
    const failure = new ProfileProviderUnavailableError('network timeout');
    const repository = new InMemoryGithubProfileRepository(
      new Map(),
      failure,
    );
    const useCase = await buildUseCase(repository);

    await expect(useCase.execute('danielbanariba')).rejects.toBe(failure);
  });
});
