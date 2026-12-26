import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Response } from 'express';
import { Observable, tap } from 'rxjs';

/**
 * Lets Stremio reuse a catalog for ten minutes, and keep showing it if the server is down.
 * Set after the handler, so that errors are never cached.
 */
@Injectable()
export class StremioCacheControlInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const res = context.switchToHttp().getResponse<Response>();
    return next.handle().pipe(
      tap(() =>
        res.setHeader(
          'Cache-Control',
          'private, max-age=600, stale-while-revalidate=3600, stale-if-error=86400',
        ),
      ),
    );
  }
}
