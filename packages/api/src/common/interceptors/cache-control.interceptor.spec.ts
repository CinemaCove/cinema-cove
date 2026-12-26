import { Controller, Get, NotFoundException, UseInterceptors } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types';
import request from 'supertest';
import { StremioCacheControlInterceptor } from './cache-control.interceptor';

@Controller()
@UseInterceptors(StremioCacheControlInterceptor)
class SomeController {
  @Get('good')
  good() {
    return { metas: [] };
  }

  @Get('bad')
  bad() {
    throw new NotFoundException();
  }
}

describe('StremioCacheControlInterceptor', () => {
  let app: INestApplication<App>;
  beforeAll(async () => {
    app = (await Test.createTestingModule({ controllers: [SomeController] }).compile()).createNestApplication();
    await app.init();
  });
  afterAll(() => app.close());

  it('lets answers be reused, but not errors', async () => {
    const good = await request(app.getHttpServer()).get('/good').expect(200);
    expect(good.headers['cache-control']).toContain('max-age=600');
    const bad = await request(app.getHttpServer()).get('/bad').expect(404);
    expect(bad.headers['cache-control']).toBeUndefined();
  });
});
