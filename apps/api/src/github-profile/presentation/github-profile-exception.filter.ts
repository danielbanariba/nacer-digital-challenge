import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  ProfileNotFoundError,
  ProfileProviderRateLimitedError,
  ProfileProviderUnavailableError,
} from '../domain/github-profile.errors';

type DomainError =
  | ProfileNotFoundError
  | ProfileProviderRateLimitedError
  | ProfileProviderUnavailableError;

/**
 * The single translation point between domain errors and HTTP.
 *
 * Because this exists, no layer below `presentation/` ever imports
 * HttpException — and changing a status code is a one-line edit here.
 */
@Catch(
  ProfileNotFoundError,
  ProfileProviderRateLimitedError,
  ProfileProviderUnavailableError,
)
export class GithubProfileExceptionFilter implements ExceptionFilter {
  catch(exception: DomainError, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    const { status, error } = this.mapToHttp(exception);

    if (
      exception instanceof ProfileProviderRateLimitedError &&
      exception.retryAfterSeconds !== undefined
    ) {
      response.setHeader('Retry-After', exception.retryAfterSeconds);
    }

    response.status(status).json({
      statusCode: status,
      error,
      message: exception.message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }

  private mapToHttp(exception: DomainError): {
    status: number;
    error: string;
  } {
    if (exception instanceof ProfileNotFoundError) {
      return { status: HttpStatus.NOT_FOUND, error: 'Profile Not Found' };
    }

    if (exception instanceof ProfileProviderRateLimitedError) {
      // 503, not 429: the caller did not exceed *our* limit — GitHub's quota
      // is exhausted on our side, which makes this a temporary outage.
      return {
        status: HttpStatus.SERVICE_UNAVAILABLE,
        error: 'Provider Rate Limited',
      };
    }

    return { status: HttpStatus.BAD_GATEWAY, error: 'Provider Unavailable' };
  }
}
