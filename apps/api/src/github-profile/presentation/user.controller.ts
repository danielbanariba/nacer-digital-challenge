import { Controller, Get, Param, UseFilters } from '@nestjs/common';
import { GetGithubProfileUseCase } from '../application/get-github-profile.use-case';
import type { GithubProfile } from '../domain/github-profile';
import { UsernameParamDto } from './dto/username-param.dto';
import { GithubProfileExceptionFilter } from './github-profile-exception.filter';

/**
 * GET /user/:username
 *
 * Thin by design: validate, delegate, return. Any logic that shows up here
 * belongs in the use case instead.
 *
 * The response is the domain entity as-is. That is a deliberate choice, not an
 * oversight — the wire contract and the domain shape coincide today, so a 1:1
 * mapper would be ceremony. Add one the moment they diverge.
 */
@Controller('user')
@UseFilters(GithubProfileExceptionFilter)
export class UserController {
  constructor(private readonly getGithubProfile: GetGithubProfileUseCase) {}

  @Get(':username')
  findOne(@Param() params: UsernameParamDto): Promise<GithubProfile> {
    return this.getGithubProfile.execute(params.username);
  }
}
