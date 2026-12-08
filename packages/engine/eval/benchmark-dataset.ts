import type { AggregationStrategy, ContentRecord, DimensionPreferenceInput } from '../src/types.js';

export interface BenchmarkFilm extends ContentRecord {
  readonly genres: readonly string[];
  readonly archetype: string;
}

export interface ModeABenchmarkIntent {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly preferences: readonly DimensionPreferenceInput[];
  readonly targetGenres: readonly string[];
  readonly excludedGenres?: readonly string[];
  /** Graded synthetic rubric relevance (0..3) keyed by archetype for reproducible offline ablation. */
  readonly archetypeRelevance: Readonly<Record<string, 0 | 1 | 2 | 3>>;
}

export interface ModeBBenchmarkScenario {
  readonly id: string;
  readonly label: string;
  readonly kind: 'cohesive' | 'eclectic';
  readonly referenceIds: readonly string[];
  /** Archetypes considered genuinely relevant (graded 1..3) for synthetic offline ablation. */
  readonly archetypeRelevance: Readonly<Record<string, 0 | 1 | 2 | 3>>;
}

export interface ContradictoryScenario {
  readonly id: string;
  readonly label: string;
  readonly preferences: readonly DimensionPreferenceInput[];
}

function makeFilm(
  index: number,
  title: string,
  year: number,
  archetype: string,
  genres: readonly string[],
  scores: Record<string, number>,
): BenchmarkFilm {
  const id = `eval:film:${String(index).padStart(2, '0')}`;
  return {
    id,
    kind: 'film',
    domain: 'film',
    canonicalTitle: title,
    displayTitle: `${title} (${year})`,
    releaseYear: year,
    genres,
    archetype,
    externalIds: {},
    scores,
    provenance: {
      provider: 'FILMANIA Synthetic Evaluation Benchmark',
      datasetVersion: 'filmania-eval-benchmark-v1.0.0',
      synthetic: true,
    },
  };
}

/**
 * 48 diverse labelled synthetic benchmark films across 16 archetypes (3 per archetype).
 * Deliberately designed so distinct experiential archetypes share conventional genre tags
 * (e.g., Sci-Fi+Drama vs Sci-Fi+Action vs Sci-Fi+Horror; Crime+Drama noir vs Action-Heist),
 * allowing reproducible comparison of 12-dimension discovery against a genre-only baseline.
 *
 * Provenance notice: All titles and scores below are synthetic benchmark fixtures authored
 * specifically for algorithmic verification — zero scores are copied from MooreMetrics or
 * any restricted third-party source.
 */
export const BENCHMARK_CATALOG: readonly BenchmarkFilm[] = [
  // 1. cerebral-scifi-quiet (Sci-Fi, Drama)
  makeFilm(1, 'Tidal Observatory', 2019, 'cerebral-scifi-quiet', ['Sci-Fi', 'Drama'], {
    scifi: 3.4, intellectual: 3.5, romance: 0.4, action_and_battle: -2.9, horror: -2.2,
    child_suitability: -0.6, criminal_intrigue: -2.4, debauchery: -2.6,
    us_minority_representation: 0.5, water_and_scenery_focus: 2.9, cult_following: 1.6, music_focus: -0.8,
  }),
  makeFilm(2, 'Quiet Meridian', 2021, 'cerebral-scifi-quiet', ['Sci-Fi', 'Drama'], {
    scifi: 3.1, intellectual: 3.7, romance: 0.9, action_and_battle: -3.2, horror: -1.9,
    child_suitability: -0.4, criminal_intrigue: -2.1, debauchery: -2.8,
    us_minority_representation: 0.8, water_and_scenery_focus: 2.4, cult_following: 1.9, music_focus: -0.4,
  }),
  makeFilm(3, 'Archive of Orbits', 2017, 'cerebral-scifi-quiet', ['Sci-Fi', 'Drama'], {
    scifi: 3.6, intellectual: 3.2, romance: -0.3, action_and_battle: -2.4, horror: -1.5,
    child_suitability: -0.9, criminal_intrigue: -1.8, debauchery: -2.3,
    us_minority_representation: 0.2, water_and_scenery_focus: 2.1, cult_following: 2.2, music_focus: -1.1,
  }),

  // 2. blockbuster-scifi-action (Sci-Fi, Drama, Action — shares Sci-Fi+Drama with cerebral sci-fi)
  makeFilm(4, 'Orbital Siege Protocol', 2022, 'blockbuster-scifi-action', ['Sci-Fi', 'Drama', 'Action'], {
    scifi: 3.5, intellectual: -1.6, romance: -0.4, action_and_battle: 3.7, horror: -1.2,
    child_suitability: 0.6, criminal_intrigue: -0.8, debauchery: -1.4,
    us_minority_representation: 0.3, water_and_scenery_focus: 0.4, cult_following: -1.9, music_focus: -1.6,
  }),
  makeFilm(5, 'Hyperion Strike Force', 2018, 'blockbuster-scifi-action', ['Sci-Fi', 'Drama'], {
    scifi: 3.2, intellectual: -2.1, romance: 0.1, action_and_battle: 3.8, horror: -1.6,
    child_suitability: 0.9, criminal_intrigue: -1.1, debauchery: -1.2,
    us_minority_representation: 0.6, water_and_scenery_focus: -0.2, cult_following: -2.3, music_focus: -1.4,
  }),
  makeFilm(6, 'Vanguard Overdrive', 2023, 'blockbuster-scifi-action', ['Sci-Fi', 'Drama', 'Adventure'], {
    scifi: 3.0, intellectual: -1.2, romance: 0.5, action_and_battle: 3.5, horror: -1.0,
    child_suitability: 0.4, criminal_intrigue: -0.5, debauchery: -0.9,
    us_minority_representation: 0.4, water_and_scenery_focus: 0.7, cult_following: -1.5, music_focus: -1.2,
  }),

  // 3. claustrophobic-scifi-horror (Sci-Fi, Horror, Thriller)
  makeFilm(7, 'Hull Breach Nine', 2016, 'claustrophobic-scifi-horror', ['Sci-Fi', 'Horror', 'Thriller'], {
    scifi: 3.3, intellectual: 1.1, romance: -2.9, action_and_battle: 1.2, horror: 3.6,
    child_suitability: -3.6, criminal_intrigue: -1.4, debauchery: -0.8,
    us_minority_representation: -0.4, water_and_scenery_focus: -3.2, cult_following: 2.1, music_focus: -2.5,
  }),
  makeFilm(8, 'Cryo Deck Zero', 2020, 'claustrophobic-scifi-horror', ['Sci-Fi', 'Horror', 'Drama'], {
    scifi: 3.1, intellectual: 1.4, romance: -2.6, action_and_battle: 0.8, horror: 3.8,
    child_suitability: -3.8, criminal_intrigue: -1.8, debauchery: -0.5,
    us_minority_representation: 0.1, water_and_scenery_focus: -3.4, cult_following: 1.8, music_focus: -2.7,
  }),
  makeFilm(9, 'Signal Under Ice', 2018, 'claustrophobic-scifi-horror', ['Sci-Fi', 'Horror', 'Thriller'], {
    scifi: 2.9, intellectual: 1.7, romance: -2.4, action_and_battle: 0.4, horror: 3.5,
    child_suitability: -3.4, criminal_intrigue: -1.2, debauchery: -1.1,
    us_minority_representation: -0.2, water_and_scenery_focus: -2.1, cult_following: 2.5, music_focus: -2.2,
  }),

  // 4. family-scifi-wonder (Sci-Fi, Family, Adventure)
  makeFilm(10, 'The Paper Satellite', 2015, 'family-scifi-wonder', ['Sci-Fi', 'Family', 'Adventure'], {
    scifi: 2.7, intellectual: 0.6, romance: -1.1, action_and_battle: -0.5, horror: -3.3,
    child_suitability: 3.6, criminal_intrigue: -3.1, debauchery: -3.7,
    us_minority_representation: 0.7, water_and_scenery_focus: 2.6, cult_following: 0.5, music_focus: 0.8,
  }),
  makeFilm(11, 'Kite Across Saturn', 2022, 'family-scifi-wonder', ['Family', 'Adventure'], {
    scifi: 3.0, intellectual: 0.3, romance: -1.4, action_and_battle: 0.2, horror: -3.5,
    child_suitability: 3.8, criminal_intrigue: -3.3, debauchery: -3.8,
    us_minority_representation: 1.1, water_and_scenery_focus: 2.9, cult_following: -0.2, music_focus: 1.2,
  }),
  makeFilm(12, 'Clockwork Greenhouse', 2019, 'family-scifi-wonder', ['Sci-Fi', 'Family', 'Drama'], {
    scifi: 2.5, intellectual: 1.1, romance: -0.8, action_and_battle: -1.1, horror: -3.1,
    child_suitability: 3.4, criminal_intrigue: -2.9, debauchery: -3.6,
    us_minority_representation: 0.4, water_and_scenery_focus: 3.1, cult_following: 0.9, music_focus: 0.6,
  }),

  // 5. prestige-crime-noir (Crime, Drama, Thriller)
  makeFilm(13, 'Rain on Dock Four', 2017, 'prestige-crime-noir', ['Crime', 'Drama', 'Thriller'], {
    scifi: -3.2, intellectual: 2.9, romance: 0.7, action_and_battle: -1.1, horror: -0.5,
    child_suitability: -2.8, criminal_intrigue: 3.6, debauchery: 0.6,
    us_minority_representation: 0.2, water_and_scenery_focus: -0.8, cult_following: 1.2, music_focus: -0.6,
  }),
  makeFilm(14, 'Velvet Ledger', 2020, 'prestige-crime-noir', ['Crime', 'Drama', 'Thriller'], {
    scifi: -3.4, intellectual: 3.1, romance: 0.4, action_and_battle: -1.4, horror: -0.3,
    child_suitability: -2.9, criminal_intrigue: 3.8, debauchery: 0.9,
    us_minority_representation: 0.5, water_and_scenery_focus: -1.3, cult_following: 1.5, music_focus: -0.9,
  }),
  makeFilm(15, 'Cold Notary', 2015, 'prestige-crime-noir', ['Crime', 'Drama'], {
    scifi: -3.1, intellectual: 3.3, romance: -0.2, action_and_battle: -1.8, horror: -0.8,
    child_suitability: -2.6, criminal_intrigue: 3.4, debauchery: 0.3,
    us_minority_representation: -0.1, water_and_scenery_focus: -1.0, cult_following: 1.0, music_focus: -1.3,
  }),

  // 6. adrenaline-action-heist (Crime, Thriller, Action — shares Crime+Thriller with noir)
  makeFilm(16, 'Vault Velocity', 2021, 'adrenaline-action-heist', ['Crime', 'Drama', 'Thriller'], {
    scifi: -2.8, intellectual: -1.4, romance: -0.3, action_and_battle: 3.6, horror: -2.1,
    child_suitability: -1.3, criminal_intrigue: 3.4, debauchery: 1.1,
    us_minority_representation: 0.4, water_and_scenery_focus: -0.6, cult_following: -1.2, music_focus: 0.2,
  }),
  makeFilm(17, 'Sixty Second Convoy', 2019, 'adrenaline-action-heist', ['Crime', 'Action', 'Thriller'], {
    scifi: -2.6, intellectual: -1.9, romance: -0.7, action_and_battle: 3.8, horror: -2.3,
    child_suitability: -1.1, criminal_intrigue: 3.2, debauchery: 0.8,
    us_minority_representation: 0.7, water_and_scenery_focus: 0.2, cult_following: -1.6, music_focus: 0.4,
  }),
  makeFilm(18, 'Chrome Escape', 2023, 'adrenaline-action-heist', ['Crime', 'Action', 'Drama'], {
    scifi: -2.4, intellectual: -1.6, romance: 0.2, action_and_battle: 3.5, horror: -2.0,
    child_suitability: -1.5, criminal_intrigue: 3.1, debauchery: 1.4,
    us_minority_representation: 0.5, water_and_scenery_focus: -0.4, cult_following: -0.9, music_focus: 0.6,
  }),

  // 7. elevated-folk-horror (Horror, Thriller, Drama — shares Horror+Thriller with slashers)
  makeFilm(19, 'Mire of the Red Alder', 2018, 'elevated-folk-horror', ['Horror', 'Thriller', 'Drama'], {
    scifi: -2.7, intellectual: 3.1, romance: -1.4, action_and_battle: -2.2, horror: 3.5,
    child_suitability: -3.5, criminal_intrigue: -1.1, debauchery: -0.2,
    us_minority_representation: -0.6, water_and_scenery_focus: 3.2, cult_following: 2.7, music_focus: -0.7,
  }),
  makeFilm(20, 'Saltmarsh Parish', 2021, 'elevated-folk-horror', ['Horror', 'Thriller'], {
    scifi: -2.9, intellectual: 3.3, romance: -1.1, action_and_battle: -2.6, horror: 3.4,
    child_suitability: -3.6, criminal_intrigue: -0.8, debauchery: -0.5,
    us_minority_representation: -0.3, water_and_scenery_focus: 3.5, cult_following: 2.4, music_focus: -0.4,
  }),
  makeFilm(21, 'Belltower at Low Tide', 2016, 'elevated-folk-horror', ['Horror', 'Drama'], {
    scifi: -3.0, intellectual: 2.8, romance: -1.8, action_and_battle: -2.0, horror: 3.7,
    child_suitability: -3.7, criminal_intrigue: -1.4, debauchery: 0.1,
    us_minority_representation: -0.8, water_and_scenery_focus: 2.9, cult_following: 2.9, music_focus: -1.0,
  }),

  // 8. midnight-slasher-excess (Horror, Thriller, Drama)
  makeFilm(22, 'Neon Motel Massacre', 2014, 'midnight-slasher-excess', ['Horror', 'Thriller'], {
    scifi: -2.9, intellectual: -2.5, romance: -1.6, action_and_battle: 1.5, horror: 3.8,
    child_suitability: -3.9, criminal_intrigue: 0.4, debauchery: 3.2,
    us_minority_representation: -0.5, water_and_scenery_focus: -2.4, cult_following: 2.8, music_focus: -0.9,
  }),
  makeFilm(23, 'Chainsaw Prom Night', 2022, 'midnight-slasher-excess', ['Horror', 'Drama', 'Thriller'], {
    scifi: -3.1, intellectual: -2.8, romance: -1.2, action_and_battle: 1.8, horror: 3.9,
    child_suitability: -4.0, criminal_intrigue: 0.1, debauchery: 3.5,
    us_minority_representation: -0.3, water_and_scenery_focus: -2.7, cult_following: 3.1, music_focus: -0.5,
  }),
  makeFilm(24, 'Blood Drive Alley', 2023, 'midnight-slasher-excess', ['Horror', 'Thriller'], {
    scifi: -2.7, intellectual: -2.2, romance: -1.9, action_and_battle: 2.1, horror: 3.6,
    child_suitability: -3.8, criminal_intrigue: 0.7, debauchery: 3.0,
    us_minority_representation: -0.2, water_and_scenery_focus: -2.2, cult_following: 2.5, music_focus: -1.1,
  }),

  // 9. intimate-arthouse-romance (Romance, Drama)
  makeFilm(25, 'Letters by Ferry', 2019, 'intimate-arthouse-romance', ['Romance', 'Drama'], {
    scifi: -3.5, intellectual: 2.8, romance: 3.6, action_and_battle: -3.4, horror: -3.5,
    child_suitability: -0.3, criminal_intrigue: -3.1, debauchery: -1.5,
    us_minority_representation: 0.4, water_and_scenery_focus: 2.8, cult_following: 1.1, music_focus: 0.6,
  }),
  makeFilm(26, 'Autumn on the Isthmus', 2020, 'intimate-arthouse-romance', ['Romance', 'Drama'], {
    scifi: -3.6, intellectual: 3.1, romance: 3.4, action_and_battle: -3.6, horror: -3.6,
    child_suitability: -0.5, criminal_intrigue: -3.2, debauchery: -1.8,
    us_minority_representation: 0.8, water_and_scenery_focus: 3.1, cult_following: 1.4, music_focus: 0.3,
  }),
  makeFilm(27, 'Two Harbors in Winter', 2016, 'intimate-arthouse-romance', ['Romance', 'Drama'], {
    scifi: -3.4, intellectual: 2.6, romance: 3.5, action_and_battle: -3.3, horror: -3.4,
    child_suitability: -0.2, criminal_intrigue: -2.9, debauchery: -1.2,
    us_minority_representation: 0.1, water_and_scenery_focus: 2.5, cult_following: 0.9, music_focus: 0.9,
  }),

  // 10. crowdpleaser-romcom (Romance, Drama / Romance, Comedy — overlaps with arthouse romance)
  makeFilm(28, 'Bakery on Fifth', 2022, 'crowdpleaser-romcom', ['Romance', 'Drama'], {
    scifi: -3.5, intellectual: -2.1, romance: 3.5, action_and_battle: -2.8, horror: -3.7,
    child_suitability: 1.4, criminal_intrigue: -3.2, debauchery: -1.4,
    us_minority_representation: 0.3, water_and_scenery_focus: -0.5, cult_following: -2.1, music_focus: -0.2,
  }),
  makeFilm(29, 'Wedding Plus Two', 2023, 'crowdpleaser-romcom', ['Romance', 'Drama', 'Comedy'], {
    scifi: -3.6, intellectual: -2.4, romance: 3.7, action_and_battle: -2.9, horror: -3.8,
    child_suitability: 1.1, criminal_intrigue: -3.4, debauchery: -0.9,
    us_minority_representation: 0.6, water_and_scenery_focus: 0.1, cult_following: -2.4, music_focus: 0.1,
  }),
  makeFilm(30, 'Seat 14B to Lisbon', 2024, 'crowdpleaser-romcom', ['Romance', 'Drama'], {
    scifi: -3.4, intellectual: -1.8, romance: 3.4, action_and_battle: -2.6, horror: -3.6,
    child_suitability: 1.6, criminal_intrigue: -3.1, debauchery: -1.6,
    us_minority_representation: 0.5, water_and_scenery_focus: 0.8, cult_following: -1.8, music_focus: 0.3,
  }),

  // 11. music-driven-melodrama (Musical, Drama, Romance)
  makeFilm(31, 'Brass Quartet in June', 2020, 'music-driven-melodrama', ['Musical', 'Drama'], {
    scifi: -3.4, intellectual: 1.6, romance: 2.9, action_and_battle: -2.7, horror: -3.4,
    child_suitability: 0.5, criminal_intrigue: -2.6, debauchery: -1.1,
    us_minority_representation: 2.5, water_and_scenery_focus: 0.4, cult_following: 0.7, music_focus: 3.8,
  }),
  makeFilm(32, 'Choir of the South Pier', 2018, 'music-driven-melodrama', ['Musical', 'Romance', 'Drama'], {
    scifi: -3.5, intellectual: 1.9, romance: 2.6, action_and_battle: -2.9, horror: -3.5,
    child_suitability: 0.8, criminal_intrigue: -2.8, debauchery: -1.4,
    us_minority_representation: 2.9, water_and_scenery_focus: 1.2, cult_following: 0.9, music_focus: 3.6,
  }),
  makeFilm(33, 'Encore at Midnight', 2022, 'music-driven-melodrama', ['Musical', 'Drama'], {
    scifi: -3.3, intellectual: 1.4, romance: 3.1, action_and_battle: -2.5, horror: -3.3,
    child_suitability: 0.3, criminal_intrigue: -2.4, debauchery: -0.7,
    us_minority_representation: 2.2, water_and_scenery_focus: -0.2, cult_following: 0.5, music_focus: 3.7,
  }),

  // 12. punk-cult-music-excess (Musical, Drama — shares exact genres with music melodrama)
  makeFilm(34, 'Feedback Basement', 2021, 'punk-cult-music-excess', ['Musical', 'Drama'], {
    scifi: -2.4, intellectual: 0.8, romance: -0.6, action_and_battle: -0.4, horror: -1.8,
    child_suitability: -3.2, criminal_intrigue: 0.3, debauchery: 3.3,
    us_minority_representation: 0.6, water_and_scenery_focus: -2.5, cult_following: 3.6, music_focus: 3.7,
  }),
  makeFilm(35, 'Amphetamine Operetta', 2023, 'punk-cult-music-excess', ['Musical', 'Drama'], {
    scifi: -2.1, intellectual: 1.2, romance: -0.2, action_and_battle: -0.8, horror: -1.4,
    child_suitability: -3.5, criminal_intrigue: 0.6, debauchery: 3.6,
    us_minority_representation: 0.3, water_and_scenery_focus: -2.8, cult_following: 3.8, music_focus: 3.5,
  }),
  makeFilm(36, 'Tape Deck Riot', 2019, 'punk-cult-music-excess', ['Musical', 'Romance', 'Drama'], {
    scifi: -2.6, intellectual: 0.5, romance: -0.9, action_and_battle: 0.1, horror: -2.0,
    child_suitability: -3.0, criminal_intrigue: 0.5, debauchery: 3.1,
    us_minority_representation: 0.9, water_and_scenery_focus: -2.2, cult_following: 3.4, music_focus: 3.6,
  }),

  // 13. coastal-social-realism (Drama)
  makeFilm(37, 'Oyster Catchers of Mobile', 2021, 'coastal-social-realism', ['Drama'], {
    scifi: -3.7, intellectual: 2.7, romance: 0.2, action_and_battle: -3.1, horror: -3.2,
    child_suitability: 0.2, criminal_intrigue: -2.2, debauchery: -2.1,
    us_minority_representation: 3.5, water_and_scenery_focus: 3.4, cult_following: 0.8, music_focus: 0.4,
  }),
  makeFilm(38, 'Bayou Meridian', 2019, 'coastal-social-realism', ['Drama'], {
    scifi: -3.6, intellectual: 2.9, romance: 0.5, action_and_battle: -3.3, horror: -3.0,
    child_suitability: 0.0, criminal_intrigue: -1.9, debauchery: -2.3,
    us_minority_representation: 3.7, water_and_scenery_focus: 3.6, cult_following: 1.1, music_focus: 0.9,
  }),
  makeFilm(39, 'Saltwater Shift', 2023, 'coastal-social-realism', ['Drama'], {
    scifi: -3.8, intellectual: 2.5, romance: -0.1, action_and_battle: -2.9, horror: -3.1,
    child_suitability: 0.4, criminal_intrigue: -2.4, debauchery: -1.9,
    us_minority_representation: 3.3, water_and_scenery_focus: 3.2, cult_following: 0.6, music_focus: 0.2,
  }),

  // 14. urban-crime-community-drama (Crime, Drama)
  makeFilm(40, 'Third Precinct Choir', 2018, 'urban-crime-community-drama', ['Crime', 'Drama'], {
    scifi: -3.5, intellectual: 2.4, romance: 0.3, action_and_battle: -0.6, horror: -2.2,
    child_suitability: -2.2, criminal_intrigue: 3.1, debauchery: 0.4,
    us_minority_representation: 3.6, water_and_scenery_focus: -2.1, cult_following: 0.7, music_focus: 1.4,
  }),
  makeFilm(41, 'Southside Dispatch', 2020, 'urban-crime-community-drama', ['Crime', 'Drama', 'Thriller'], {
    scifi: -3.4, intellectual: 2.6, romance: -0.1, action_and_battle: -0.2, horror: -2.0,
    child_suitability: -2.5, criminal_intrigue: 3.3, debauchery: 0.7,
    us_minority_representation: 3.4, water_and_scenery_focus: -2.4, cult_following: 0.9, music_focus: 1.1,
  }),
  makeFilm(42, 'Corner Store Testimony', 2022, 'urban-crime-community-drama', ['Crime', 'Drama'], {
    scifi: -3.6, intellectual: 2.8, romance: 0.5, action_and_battle: -0.9, horror: -2.4,
    child_suitability: -1.9, criminal_intrigue: 2.9, debauchery: 0.2,
    us_minority_representation: 3.8, water_and_scenery_focus: -1.8, cult_following: 1.0, music_focus: 1.6,
  }),

  // 15. family-scenic-adventure (Family, Adventure, Drama)
  makeFilm(43, 'Canoe to Heron Island', 2016, 'family-scenic-adventure', ['Family', 'Adventure', 'Drama'], {
    scifi: -3.1, intellectual: 0.4, romance: -1.3, action_and_battle: -1.2, horror: -3.6,
    child_suitability: 3.8, criminal_intrigue: -3.5, debauchery: -3.9,
    us_minority_representation: 0.8, water_and_scenery_focus: 3.7, cult_following: -0.4, music_focus: 1.1,
  }),
  makeFilm(44, 'Lanterns on the Fjord', 2020, 'family-scenic-adventure', ['Family', 'Adventure'], {
    scifi: -2.9, intellectual: 0.7, romance: -1.1, action_and_battle: -0.9, horror: -3.5,
    child_suitability: 3.6, criminal_intrigue: -3.3, debauchery: -3.8,
    us_minority_representation: 0.5, water_and_scenery_focus: 3.8, cult_following: 0.1, music_focus: 1.4,
  }),
  makeFilm(45, 'The Pelicans of Cedar Key', 2023, 'family-scenic-adventure', ['Family', 'Adventure', 'Drama'], {
    scifi: -3.3, intellectual: 0.2, romance: -1.5, action_and_battle: -1.4, horror: -3.7,
    child_suitability: 3.9, criminal_intrigue: -3.6, debauchery: -3.9,
    us_minority_representation: 1.2, water_and_scenery_focus: 3.5, cult_following: -0.6, music_focus: 0.9,
  }),

  // 16. transgressive-satire-cult (Comedy, Drama)
  makeFilm(46, 'Banquet of Parasites', 2017, 'transgressive-satire-cult', ['Comedy', 'Drama'], {
    scifi: -2.2, intellectual: 2.9, romance: -0.8, action_and_battle: -1.5, horror: -0.9,
    child_suitability: -3.6, criminal_intrigue: 1.2, debauchery: 3.5,
    us_minority_representation: 0.1, water_and_scenery_focus: -1.7, cult_following: 3.5, music_focus: -0.4,
  }),
  makeFilm(47, 'Gilded Hangover', 2021, 'transgressive-satire-cult', ['Comedy', 'Drama'], {
    scifi: -2.5, intellectual: 2.6, romance: -0.4, action_and_battle: -1.2, horror: -1.3,
    child_suitability: -3.4, criminal_intrigue: 1.5, debauchery: 3.7,
    us_minority_representation: 0.4, water_and_scenery_focus: -1.4, cult_following: 3.3, music_focus: -0.2,
  }),
  makeFilm(48, 'Velour Syndicate', 2019, 'transgressive-satire-cult', ['Comedy', 'Drama', 'Crime'], {
    scifi: -2.0, intellectual: 3.1, romance: -1.1, action_and_battle: -1.7, horror: -0.6,
    child_suitability: -3.7, criminal_intrigue: 1.8, debauchery: 3.4,
    us_minority_representation: -0.2, water_and_scenery_focus: -1.9, cult_following: 3.7, music_focus: -0.7,
  }),
];

/**
 * 12 nuanced Mode A intents testing whether 12D weighted preference discovery outperforms
 * conventional genre-only filtering when experiential nuance cuts across standard genres.
 */
export const MODE_A_BENCHMARK_INTENTS: readonly ModeABenchmarkIntent[] = [
  {
    id: 'intent-01',
    label: 'Quiet cerebral sci-fi with natural scenery (no action, no horror)',
    description: 'Distinguishes contemplative sci-fi from space opera action and sci-fi horror.',
    preferences: [
      { key: 'scifi', enabled: true, target: 3.3, weight: 2 },
      { key: 'intellectual', enabled: true, target: 3.4, weight: 2 },
      { key: 'action_and_battle', enabled: true, target: -3.0, weight: 2 },
      { key: 'horror', enabled: true, target: -2.2, weight: 1 },
      { key: 'water_and_scenery_focus', enabled: true, target: 2.5, weight: 1 },
    ],
    targetGenres: ['Sci-Fi', 'Drama'],
    excludedGenres: ['Action', 'Horror'],
    archetypeRelevance: { 'cerebral-scifi-quiet': 3, 'family-scifi-wonder': 1 },
  },
  {
    id: 'intent-02',
    label: 'Claustrophobic terrifying sci-fi (indoors, adults-only)',
    description: 'Targets sci-fi horror while rejecting scenic family or contemplative sci-fi.',
    preferences: [
      { key: 'scifi', enabled: true, target: 3.2, weight: 2 },
      { key: 'horror', enabled: true, target: 3.6, weight: 3 },
      { key: 'water_and_scenery_focus', enabled: true, target: -3.0, weight: 1 },
      { key: 'child_suitability', enabled: true, target: -3.5, weight: 1 },
    ],
    targetGenres: ['Sci-Fi', 'Horror'],
    archetypeRelevance: { 'claustrophobic-scifi-horror': 3, 'elevated-folk-horror': 1 },
  },
  {
    id: 'intent-03',
    label: 'Cerebral slow-burn noir (crime without blockbuster shootouts)',
    description: 'Separates slow-burn prestige noir from adrenaline action heists.',
    preferences: [
      { key: 'criminal_intrigue', enabled: true, target: 3.6, weight: 3 },
      { key: 'intellectual', enabled: true, target: 3.1, weight: 2 },
      { key: 'action_and_battle', enabled: true, target: -1.5, weight: 2 },
      { key: 'us_minority_representation', enabled: true, target: 0.2, weight: 1 },
    ],
    targetGenres: ['Crime', 'Drama', 'Thriller'],
    excludedGenres: ['Action'],
    archetypeRelevance: { 'prestige-crime-noir': 3, 'urban-crime-community-drama': 2 },
  },
  {
    id: 'intent-04',
    label: 'Elevated atmospheric coastal folk horror (demanding, no splatter excess)',
    description: 'Separates intellectual scenic folk horror from debauched slasher excess.',
    preferences: [
      { key: 'horror', enabled: true, target: 3.5, weight: 3 },
      { key: 'intellectual', enabled: true, target: 3.1, weight: 2 },
      { key: 'water_and_scenery_focus', enabled: true, target: 3.2, weight: 2 },
      { key: 'debauchery', enabled: true, target: -0.3, weight: 1 },
    ],
    targetGenres: ['Horror', 'Drama'],
    archetypeRelevance: { 'elevated-folk-horror': 3, 'claustrophobic-scifi-horror': 1 },
  },
  {
    id: 'intent-05',
    label: 'Wholesome scenic family adventure (non-sci-fi, gentle)',
    description: 'Distinguishes grounded coastal family stories from sci-fi family films.',
    preferences: [
      { key: 'child_suitability', enabled: true, target: 3.8, weight: 3 },
      { key: 'water_and_scenery_focus', enabled: true, target: 3.6, weight: 2 },
      { key: 'scifi', enabled: true, target: -3.1, weight: 2 },
      { key: 'debauchery', enabled: true, target: -3.8, weight: 1 },
    ],
    targetGenres: ['Family', 'Adventure'],
    excludedGenres: ['Sci-Fi'],
    archetypeRelevance: { 'family-scenic-adventure': 3, 'family-scifi-wonder': 1 },
  },
  {
    id: 'intent-06',
    label: 'Intimate intellectually demanding coastal romance (not light rom-com)',
    description: 'Separates contemplative arthouse romance from crowdpleasing rom-coms.',
    preferences: [
      { key: 'romance', enabled: true, target: 3.5, weight: 3 },
      { key: 'intellectual', enabled: true, target: 2.9, weight: 2 },
      { key: 'water_and_scenery_focus', enabled: true, target: 2.8, weight: 2 },
      { key: 'action_and_battle', enabled: true, target: -3.4, weight: 1 },
    ],
    targetGenres: ['Romance', 'Drama'],
    excludedGenres: ['Comedy'],
    archetypeRelevance: { 'intimate-arthouse-romance': 3, 'music-driven-melodrama': 1 },
  },
  {
    id: 'intent-07',
    label: 'Rebellious cult music cinema with raw excess',
    description: 'Distinguishes punk cult musical excess from earnest romantic musicals.',
    preferences: [
      { key: 'music_focus', enabled: true, target: 3.6, weight: 3 },
      { key: 'cult_following', enabled: true, target: 3.6, weight: 2 },
      { key: 'debauchery', enabled: true, target: 3.3, weight: 2 },
      { key: 'child_suitability', enabled: true, target: -3.2, weight: 1 },
    ],
    targetGenres: ['Musical', 'Comedy'],
    archetypeRelevance: { 'punk-cult-music-excess': 3, 'transgressive-satire-cult': 1 },
  },
  {
    id: 'intent-08',
    label: 'Soulful music-centered romance with strong U.S. minority representation',
    description: 'Targets warm musical melodrama with strong cultural representation.',
    preferences: [
      { key: 'music_focus', enabled: true, target: 3.7, weight: 3 },
      { key: 'romance', enabled: true, target: 2.9, weight: 2 },
      { key: 'us_minority_representation', enabled: true, target: 2.6, weight: 2 },
      { key: 'debauchery', enabled: true, target: -1.1, weight: 1 },
    ],
    targetGenres: ['Musical', 'Romance', 'Drama'],
    archetypeRelevance: { 'music-driven-melodrama': 3, 'urban-crime-community-drama': 1 },
  },
  {
    id: 'intent-09',
    label: 'Coastal social realism centered on U.S. minority communities (quiet, grounded)',
    description: 'Genre alone ("Drama") matches 30+ films; 12D isolates representation + scenery + quiet.',
    preferences: [
      { key: 'us_minority_representation', enabled: true, target: 3.5, weight: 3 },
      { key: 'water_and_scenery_focus', enabled: true, target: 3.4, weight: 2 },
      { key: 'intellectual', enabled: true, target: 2.7, weight: 2 },
      { key: 'criminal_intrigue', enabled: true, target: -2.2, weight: 1 },
    ],
    targetGenres: ['Drama'],
    archetypeRelevance: { 'coastal-social-realism': 3, 'intimate-arthouse-romance': 1 },
  },
  {
    id: 'intent-10',
    label: 'Urban community crime drama with social depth and representation',
    description: 'Distinguishes grounded community crime drama from classical noir and heist spectacle.',
    preferences: [
      { key: 'criminal_intrigue', enabled: true, target: 3.1, weight: 2 },
      { key: 'us_minority_representation', enabled: true, target: 3.6, weight: 3 },
      { key: 'intellectual', enabled: true, target: 2.6, weight: 2 },
      { key: 'water_and_scenery_focus', enabled: true, target: -2.1, weight: 1 },
    ],
    targetGenres: ['Crime', 'Drama'],
    archetypeRelevance: { 'urban-crime-community-drama': 3, 'prestige-crime-noir': 1 },
  },
  {
    id: 'intent-11',
    label: 'Sharp transgressive cult satire (intellectual + debauched, no horror)',
    description: 'Genre ("Comedy", "Drama") confuses this with light rom-coms or musicals.',
    preferences: [
      { key: 'intellectual', enabled: true, target: 2.9, weight: 2 },
      { key: 'debauchery', enabled: true, target: 3.5, weight: 3 },
      { key: 'cult_following', enabled: true, target: 3.5, weight: 2 },
      { key: 'horror', enabled: true, target: -1.0, weight: 1 },
    ],
    targetGenres: ['Comedy', 'Drama'],
    archetypeRelevance: { 'transgressive-satire-cult': 3, 'punk-cult-music-excess': 1 },
  },
  {
    id: 'intent-12',
    label: 'High-octane crime heist spectacle (easy-watching action, not slow noir)',
    description: 'Targets fast-paced heist entertainment while filtering out contemplative crime dramas.',
    preferences: [
      { key: 'action_and_battle', enabled: true, target: 3.6, weight: 3 },
      { key: 'criminal_intrigue', enabled: true, target: 3.3, weight: 2 },
      { key: 'intellectual', enabled: true, target: -1.6, weight: 2 },
      { key: 'scifi', enabled: true, target: -2.6, weight: 1 },
    ],
    targetGenres: ['Crime', 'Action'],
    archetypeRelevance: { 'adrenaline-action-heist': 3, 'blockbuster-scifi-action': 1 },
  },
];

/**
 * 8 Mode B reference-film scenarios (4 cohesive sets, 4 eclectic multi-cluster sets).
 */
export const MODE_B_BENCHMARK_SCENARIOS: readonly ModeBBenchmarkScenario[] = [
  // Cohesive sets
  {
    id: 'ref-cohesive-01',
    label: 'Two quiet cerebral sci-fi films',
    kind: 'cohesive',
    referenceIds: ['eval:film:01', 'eval:film:02'],
    archetypeRelevance: { 'cerebral-scifi-quiet': 3, 'family-scifi-wonder': 1 },
  },
  {
    id: 'ref-cohesive-02',
    label: 'Two prestige crime noir titles',
    kind: 'cohesive',
    referenceIds: ['eval:film:13', 'eval:film:14'],
    archetypeRelevance: { 'prestige-crime-noir': 3, 'urban-crime-community-drama': 2 },
  },
  {
    id: 'ref-cohesive-03',
    label: 'Two elevated coastal folk horror films',
    kind: 'cohesive',
    referenceIds: ['eval:film:19', 'eval:film:20'],
    archetypeRelevance: { 'elevated-folk-horror': 3, 'claustrophobic-scifi-horror': 1 },
  },
  {
    id: 'ref-cohesive-04',
    label: 'Two coastal social realism dramas',
    kind: 'cohesive',
    referenceIds: ['eval:film:37', 'eval:film:38'],
    archetypeRelevance: { 'coastal-social-realism': 3, 'intimate-arthouse-romance': 1, 'family-scenic-adventure': 1 },
  },
  // Eclectic multi-cluster sets
  {
    id: 'ref-eclectic-01',
    label: 'Cerebral Sci-Fi + Intimate Coastal Romance (quiet & contemplative bridge)',
    kind: 'eclectic',
    referenceIds: ['eval:film:01', 'eval:film:25'],
    archetypeRelevance: {
      'cerebral-scifi-quiet': 3,
      'intimate-arthouse-romance': 3,
      'coastal-social-realism': 2,
    },
  },
  {
    id: 'ref-eclectic-02',
    label: 'Elevated Folk Horror + Prestige Crime Noir (dark intellectual bridge)',
    kind: 'eclectic',
    referenceIds: ['eval:film:19', 'eval:film:13'],
    archetypeRelevance: {
      'elevated-folk-horror': 3,
      'prestige-crime-noir': 3,
      'transgressive-satire-cult': 1,
    },
  },
  {
    id: 'ref-eclectic-03',
    label: 'Punk Cult Music Excess + Transgressive Cult Satire (offbeat excess bridge)',
    kind: 'eclectic',
    referenceIds: ['eval:film:34', 'eval:film:46'],
    archetypeRelevance: {
      'punk-cult-music-excess': 3,
      'transgressive-satire-cult': 3,
      'midnight-slasher-excess': 1,
    },
  },
  {
    id: 'ref-eclectic-04',
    label: 'Family Sci-Fi Wonder + Family Scenic Adventure (wholesome wonder bridge)',
    kind: 'eclectic',
    referenceIds: ['eval:film:10', 'eval:film:43'],
    archetypeRelevance: {
      'family-scifi-wonder': 3,
      'family-scenic-adventure': 3,
      'coastal-social-realism': 1,
    },
  },
  {
    id: 'ref-eclectic-05',
    label: 'Claustrophobic Sci-Fi Horror + Wholesome Family Scenic Adventure (opposite poles)',
    kind: 'eclectic',
    referenceIds: ['eval:film:07', 'eval:film:43'],
    archetypeRelevance: {
      'claustrophobic-scifi-horror': 3,
      'family-scenic-adventure': 3,
      'family-scifi-wonder': 1,
    },
  },
  {
    id: 'ref-eclectic-06',
    label: 'Midnight Slasher Excess + Crowdpleaser Rom-Com (opposite poles)',
    kind: 'eclectic',
    referenceIds: ['eval:film:22', 'eval:film:28'],
    archetypeRelevance: {
      'midnight-slasher-excess': 3,
      'crowdpleaser-romcom': 3,
    },
  },
];

export const MODE_B_STRATEGIES: readonly AggregationStrategy[] = [
  'mean-similarity',
  'centroid',
  'max-similarity',
];

/**
 * 4 contradictory / near-impossible preference combinations for stress-testing honesty & calibration.
 */
export const CONTRADICTORY_SCENARIOS: readonly ContradictoryScenario[] = [
  {
    id: 'contra-01',
    label: 'Family-friendly (+3.8) + Terrifying Horror (+3.8) + Extreme Debauchery (+3.8)',
    preferences: [
      { key: 'child_suitability', enabled: true, target: 3.8, weight: 2 },
      { key: 'horror', enabled: true, target: 3.8, weight: 2 },
      { key: 'debauchery', enabled: true, target: 3.8, weight: 2 },
    ],
  },
  {
    id: 'contra-02',
    label: 'Non-stop Action (+3.8) + Pure Quiet Contemplative Romance (+3.8) + Family (+3.8) + Cult Horror (+3.5)',
    preferences: [
      { key: 'action_and_battle', enabled: true, target: 3.8, weight: 2 },
      { key: 'romance', enabled: true, target: 3.8, weight: 2 },
      { key: 'child_suitability', enabled: true, target: 3.8, weight: 2 },
      { key: 'horror', enabled: true, target: 3.5, weight: 2 },
    ],
  },
  {
    id: 'contra-03',
    label: 'All 12 dimensions pinned to +3.8 simultaneously',
    preferences: [
      { key: 'scifi', enabled: true, target: 3.8, weight: 1 },
      { key: 'intellectual', enabled: true, target: 3.8, weight: 1 },
      { key: 'romance', enabled: true, target: 3.8, weight: 1 },
      { key: 'action_and_battle', enabled: true, target: 3.8, weight: 1 },
      { key: 'horror', enabled: true, target: 3.8, weight: 1 },
      { key: 'child_suitability', enabled: true, target: 3.8, weight: 1 },
      { key: 'criminal_intrigue', enabled: true, target: 3.8, weight: 1 },
      { key: 'debauchery', enabled: true, target: 3.8, weight: 1 },
      { key: 'us_minority_representation', enabled: true, target: 3.8, weight: 1 },
      { key: 'water_and_scenery_focus', enabled: true, target: 3.8, weight: 1 },
      { key: 'cult_following', enabled: true, target: 3.8, weight: 1 },
      { key: 'music_focus', enabled: true, target: 3.8, weight: 1 },
    ],
  },
  {
    id: 'contra-04',
    label: 'Wholesome Family (+3.8) + Hardcore Crime Underworld (+3.8) + Pure Sci-Fi (+3.8) + Musical (+3.8)',
    preferences: [
      { key: 'child_suitability', enabled: true, target: 3.8, weight: 2 },
      { key: 'criminal_intrigue', enabled: true, target: 3.8, weight: 2 },
      { key: 'scifi', enabled: true, target: 3.8, weight: 2 },
      { key: 'music_focus', enabled: true, target: 3.8, weight: 2 },
    ],
  },
];
