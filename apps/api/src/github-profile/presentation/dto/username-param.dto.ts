import { Matches, MaxLength } from 'class-validator';

/**
 * GitHub username rules: 1-39 characters, alphanumeric or single hyphens,
 * never starting or ending with a hyphen.
 *
 * Validating the format here is not cosmetic — it stops anything that could
 * alter the shape of the upstream URL from ever reaching the adapter.
 */
export class UsernameParamDto {
  @MaxLength(39, { message: 'username must be at most 39 characters long' })
  @Matches(/^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/, {
    message:
      'username must be a valid GitHub username: letters, digits and single hyphens, not starting or ending with a hyphen',
  })
  username!: string;
}
