import type {
  MovieDetailsWithAppends,
  TvShowDetailsWithAppend,
} from '@cinemacove/tmdb-client/v3';
import { summariseMovie, summariseTvShow } from '../shared/infrastructure/tmdb/tmdb-summaries';
import type { TmdbService } from '../shared/infrastructure/tmdb/tmdb.service';
import { StremioService } from './stremio.service';
import type { AddonConfig } from './types/addon-config.interface';

const person = (i: number) => ({
  adult: false, gender: 2, id: 1000 + i, knownForDepartment: 'Acting', name: `Person ${i * 7919}`, originalName: `Person ${i * 7919}`,
  popularity: 12.345 + i, profilePath: `/${(i * 48271).toString(36)}abcdefGHIJKLmnopq.jpg`, creditId: `52fe4250c3a36847f80149${i}`,
});
const common = {
  id: 550, overview: 'A ticking-time-bomb insomniac and a slippery soap salesman. '.repeat(5), posterPath: '/poster.jpg', voteAverage: 8.438, originalLanguage: 'en',
  genres: [{ id: 18, name: 'Drama' }, { id: 53, name: 'Thriller' }],
  productionCountries: [{ iso31661: 'DE', name: 'Germany' }, { iso31661: 'US', name: 'United States of America' }],
  credits: {
    // Out of order on purpose: TMDB doesn't promise one.
    cast: Array.from({ length: 77 }, (_, i) => ({ ...person(i), castId: i, character: `Character ${i}`, order: (i * 5) % 77 })),
    crew: Array.from({ length: 180 }, (_, i) => ({ ...person(500 + i), department: 'Crew', job: i === 40 || i === 90 ? 'Director' : 'Grip' })),
  },
  videos: {
    results: Array.from({ length: 12 }, (_, i) => ({
      id: `v${i}`, iso6391: 'en', iso31661: 'US', key: `key${i}`, name: `Video number ${i}`, site: i % 4 ? 'YouTube' : 'Vimeo', size: 1080, type: i % 3 ? 'Trailer' : 'Clip', official: true, publishedAt: '2015-02-26T03:19:25.000Z',
    })),
  },
};
const movie = { ...common, imdbId: 'tt0137523', originalTitle: 'Fight Club', releaseDate: '1999-10-15', runtime: 139 } as unknown as MovieDetailsWithAppends;
const show = {
  ...common, name: 'Breaking Bad', firstAirDate: '2008-01-20', lastAirDate: '2013-09-29', episodeRunTime: [45, 47], externalIds: { id: 1396, imdbId: 'tt0903747', facebookId: 'BreakingBad' },
} as unknown as TvShowDetailsWithAppend;

const service = (movieDetails: unknown, showDetails: unknown) =>
  new StremioService(
    {
      getMovieDetails: () => Promise.resolve(movieDetails),
      getTvShowDetails: () => Promise.resolve(showDetails),
      getCustomListItems: () => Promise.resolve({ itemCount: 2, items: [{ id: 550, mediaType: 'movie', posterPath: '/m.jpg' }, { id: 1396, mediaType: 'tv', posterPath: '/t.jpg' }] }),
      discoverTvShows: () => Promise.resolve({ results: [{ id: 1396, posterPath: '/t.jpg' }] }),
      discoverMovies: () => Promise.resolve({ results: [{ id: 550, posterPath: '/m.jpg' }] }),
    } as unknown as TmdbService,
    {} as never,
    {} as never,
  );
const config = { tmdbListId: '1' } as AddonConfig;

describe('StremioService', () => {
  const full = service(movie, show), slim = service(summariseMovie(movie), summariseTvShow(show));

  it('builds the same catalogs from what is cached as from the whole TMDB answer', async () => {
    const list = await slim.buildCuratedListCatalog(config, 0);
    expect(list).toEqual(await full.buildCuratedListCatalog(config, 0));
    expect(list.metas).toHaveLength(2);
    expect(list.metas[0]).toMatchObject({ id: 'tt0137523', runtime: '2h 19m', director: [person(540).name, person(590).name] });
    expect(list.metas[0].cast).toHaveLength(5);
    expect(await slim.buildCatalog('movie', 'x-en', 0)).toEqual(await full.buildCatalog('movie', 'x-en', 0));
  });

  it('identifies discovered TV shows by their IMDb id', async () => {
    const { metas } = await slim.buildCatalog('tv', 'x-en', 0);
    expect(metas[0].id).toBe('tt0903747');
  });

  it('keeps only a small part of each answer', () => {
    const size = (v: unknown) => Buffer.byteLength(JSON.stringify(v));
    expect(size(summariseMovie(movie))).toBeLessThan(size(movie) / 20);
  });
});
