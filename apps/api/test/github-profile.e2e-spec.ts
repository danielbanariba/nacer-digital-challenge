import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import {
  GITHUB_PROFILE_REPOSITORY,
  type GithubProfileRepository,
} from '../src/github-profile/domain/github-profile.repository';
import type { GithubProfile } from '../src/github-profile/domain/github-profile';
import {
  ProfileNotFoundError,
  ProfileProviderRateLimitedError,
  ProfileProviderUnavailableError,
} from '../src/github-profile/domain/github-profile.errors';

const knownProfile: GithubProfile = {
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
};

/**
 * The port is swapped for a fake, so these tests exercise routing, validation,
 * serialization and error mapping without ever touching api.github.com. They
 * are fast, deterministic, and immune to GitHub's rate limit.
 */
class StubGithubProfileRepository implements GithubProfileRepository {
  failure?: Error;

  findByUsername(username: string): Promise<GithubProfile> {
    if (this.failure) return Promise.reject(this.failure);
    if (username !== 'danielbanariba') {
      return Promise.reject(new ProfileNotFoundError(username));
    }
    return Promise.resolve(knownProfile);
  }
}

describe('GithubProfile (e2e)', () => {
  let app: INestApplication;
  let repository: StubGithubProfileRepository;

  beforeAll(async () => {
    repository = new StubGithubProfileRepository();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(GITHUB_PROFILE_REPOSITORY)
      .useValue(repository)
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(() => {
    repository.failure = undefined;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /user/:username', () => {
    it('returns 200 with the full profile', async () => {
      const response = await request(app.getHttpServer())
        .get('/user/danielbanariba')
        .expect(200);

      expect(response.body).toEqual(knownProfile);
    });

    it('exposes every field the frontend renders', async () => {
      const { body } = await request(app.getHttpServer()).get(
        '/user/danielbanariba',
      );

      expect(Object.keys(body).sort()).toEqual(
        [
          'avatarUrl',
          'bio',
          'blog',
          'company',
          'createdAt',
          'followers',
          'following',
          'location',
          'name',
          'profileUrl',
          'publicGists',
          'publicRepos',
          'twitterUsername',
          'updatedAt',
          'username',
        ].sort(),
      );
    });

    it('is case-insensitive', async () => {
      await request(app.getHttpServer())
        .get('/user/DanielBAnariba')
        .expect(200);
    });

    it('returns 404 for an unknown username', async () => {
      const response = await request(app.getHttpServer())
        .get('/user/this-user-does-not-exist-999')
        .expect(404);

      expect(response.body).toMatchObject({
        statusCode: 404,
        error: 'Profile Not Found',
        path: '/user/this-user-does-not-exist-999',
      });
      expect(response.body.timestamp).toEqual(expect.any(String));
    });

    it('returns 400 for a malformed username', async () => {
      await request(app.getHttpServer()).get('/user/-starts-with-hyphen').expect(400);
      await request(app.getHttpServer()).get('/user/has_underscore').expect(400);
      await request(app.getHttpServer()).get('/user/double--hyphen').expect(400);
      await request(app.getHttpServer()).get(`/user/${'a'.repeat(40)}`).expect(400);
    });

    it('returns 502 when the provider is unavailable', async () => {
      repository.failure = new ProfileProviderUnavailableError('network timeout');

      const response = await request(app.getHttpServer())
        .get('/user/danielbanariba')
        .expect(502);

      expect(response.body).toMatchObject({
        statusCode: 502,
        error: 'Provider Unavailable',
      });
    });

    it('returns 503 with Retry-After when the provider rate limit is hit', async () => {
      repository.failure = new ProfileProviderRateLimitedError(60);

      const response = await request(app.getHttpServer())
        .get('/user/danielbanariba')
        .expect(503);

      expect(response.headers['retry-after']).toBe('60');
      expect(response.body).toMatchObject({
        statusCode: 503,
        error: 'Provider Rate Limited',
      });
    });
  });

  describe('GET /health', () => {
    it('reports the service as healthy without calling the provider', async () => {
      repository.failure = new ProfileProviderUnavailableError('github is down');

      const response = await request(app.getHttpServer())
        .get('/health')
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'ok',
        service: 'nacer-digital-api',
      });
    });
  });
});
