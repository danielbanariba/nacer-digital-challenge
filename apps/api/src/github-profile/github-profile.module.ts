import { Module } from '@nestjs/common';
import { GetGithubProfileUseCase } from './application/get-github-profile.use-case';
import { GITHUB_PROFILE_REPOSITORY } from './domain/github-profile.repository';
import { GithubApiProfileRepository } from './infrastructure/github-api-profile.repository';
import { UserController } from './presentation/user.controller';

/**
 * The composition root for this feature — the only place where the abstract
 * port is bound to a concrete adapter. Swapping GitHub for another provider
 * is a one-line change on the `useClass` below.
 */
@Module({
  controllers: [UserController],
  providers: [
    GetGithubProfileUseCase,
    {
      provide: GITHUB_PROFILE_REPOSITORY,
      useClass: GithubApiProfileRepository,
    },
  ],
})
export class GithubProfileModule {}
