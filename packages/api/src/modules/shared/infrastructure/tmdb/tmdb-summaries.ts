import type {
  ListDetailsResult,
  MovieDetailsWithAppends,
  TvShowDetailsWithAppend,
} from '@cinemacove/tmdb-client/v3';

/**
 * Only the fields that the catalogs use. The cache lives in a remote database, so whatever is
 * kept here is sent over the network, and a full TMDB answer has every cast and crew member.
 */
type Named = { name: string };

interface Credits {
  crew: { name: string; job: string }[];
  cast: { name: string; order: number }[];
}

interface Videos {
  results: { site: string; type: string; key: string }[];
}

export type MovieSummary = Pick<
  MovieDetailsWithAppends,
  | 'id'
  | 'imdbId'
  | 'posterPath'
  | 'originalTitle'
  | 'overview'
  | 'releaseDate'
  | 'voteAverage'
  | 'runtime'
  | 'originalLanguage'
> & { genres: Named[]; productionCountries: Named[]; credits: Credits; videos: Videos };

export type TvShowSummary = Pick<
  TvShowDetailsWithAppend,
  | 'id'
  | 'name'
  | 'posterPath'
  | 'overview'
  | 'firstAirDate'
  | 'lastAirDate'
  | 'voteAverage'
  | 'episodeRunTime'
  | 'originalLanguage'
> & {
  genres: Named[];
  productionCountries: Named[];
  credits: Credits;
  videos: Videos;
  externalIds?: { imdbId?: string };
};

export interface ListPageSummary {
  itemCount: number;
  items: { id: number; mediaType: string; posterPath: string }[];
}

export interface DiscoverPageSummary {
  results: { id: number; posterPath: string }[];
}

const names = (list?: readonly Named[]): Named[] => (list ?? []).map(({ name }) => ({ name }));

const credits = (from: MovieDetailsWithAppends['credits'] | TvShowDetailsWithAppend['credits']): Credits => ({
  crew: (from?.crew ?? [])
    .filter((c) => c.job === 'Director')
    .map(({ name, job }) => ({ name, job })),
  cast: [...(from?.cast ?? [])]
    .sort((a, b) => a.order - b.order)
    .slice(0, 5)
    .map(({ name, order }) => ({ name, order })),
});

const trailers = (from: MovieDetailsWithAppends['videos'] | TvShowDetailsWithAppend['videos']): Videos => ({
  results: (from?.results ?? [])
    .filter((v) => v.site === 'YouTube' && v.type === 'Trailer')
    .map(({ site, type, key }) => ({ site, type, key })),
});

export const summariseMovie = (d: MovieDetailsWithAppends): MovieSummary => ({
  id: d.id,
  imdbId: d.imdbId,
  posterPath: d.posterPath,
  originalTitle: d.originalTitle,
  overview: d.overview,
  releaseDate: d.releaseDate,
  voteAverage: d.voteAverage,
  runtime: d.runtime,
  originalLanguage: d.originalLanguage,
  genres: names(d.genres),
  productionCountries: names(d.productionCountries),
  credits: credits(d.credits),
  videos: trailers(d.videos),
});

export const summariseTvShow = (d: TvShowDetailsWithAppend): TvShowSummary => ({
  id: d.id,
  name: d.name,
  posterPath: d.posterPath,
  overview: d.overview,
  firstAirDate: d.firstAirDate,
  lastAirDate: d.lastAirDate,
  voteAverage: d.voteAverage,
  episodeRunTime: d.episodeRunTime.slice(0, 1),
  originalLanguage: d.originalLanguage,
  genres: names(d.genres),
  productionCountries: names(d.productionCountries),
  credits: credits(d.credits),
  videos: trailers(d.videos),
  externalIds: { imdbId: d.externalIds?.imdbId },
});

export const summariseListPage = (d: ListDetailsResult): ListPageSummary => ({
  itemCount: d.itemCount,
  items: d.items.map(({ id, mediaType, posterPath }) => ({ id, mediaType, posterPath })),
});

export const summariseDiscoverPage = (d: {
  results: readonly { id: number; posterPath: string }[];
}): DiscoverPageSummary => ({
  results: d.results.map(({ id, posterPath }) => ({ id, posterPath })),
});
