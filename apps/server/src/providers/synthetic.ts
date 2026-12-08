import type { ContentDomain, ContentRecord } from '@filmania/engine';
import type { CatalogProvider, CatalogSnapshot } from './types.js';

const SYNTHETIC_FILM_DATASET_VERSION = 'synthetic-fixture-v1.0';

type ScoreVector = Readonly<Record<string, number | null>>;

interface RawSyntheticItem {
  id: string;
  title: string;
  year: number;
  synopsis: string;
  runtime: number;
  scores: ScoreVector;
}

/**
 * Clearly labelled synthetic fixture films for deterministic tests, CI, and offline development.
 * Titles are explicitly prefixed "Synthetic Study" so synthetic records can NEVER be mistaken
 * for real catalogue entries.
 */
const SYNTHETIC_FILMS: readonly RawSyntheticItem[] = [
  {
    id: 'syn-film-01',
    title: 'Synthetic Study 01: Orbital Silence',
    year: 2019,
    synopsis: 'Fixture record representing contemplative, high-concept speculative cinema.',
    runtime: 128,
    scores: { scifi: 3.6, intellectual: 3.4, romance: -1.1, action_and_battle: -1.6, horror: -0.9, child_suitability: -1.4, criminal_intrigue: -2.1, debauchery: -2.4, us_minority_representation: 0.2, water_and_scenery_focus: 2.3, cult_following: 2.2, music_focus: -1.2 },
  },
  {
    id: 'syn-film-02',
    title: 'Synthetic Study 02: Glass Observatory',
    year: 2021,
    synopsis: 'Fixture record representing cerebral near-future mystery with restrained pacing.',
    runtime: 119,
    scores: { scifi: 3.1, intellectual: 3.2, romance: -0.6, action_and_battle: -1.9, horror: -0.4, child_suitability: -1.5, criminal_intrigue: -0.8, debauchery: -1.9, us_minority_representation: 0.4, water_and_scenery_focus: 1.7, cult_following: 2.0, music_focus: -1.6 },
  },
  {
    id: 'syn-film-03',
    title: 'Synthetic Study 03: Signal Beyond Ice',
    year: 2016,
    synopsis: 'Fixture record blending atmospheric science fiction with eerie psychological dread.',
    runtime: 112,
    scores: { scifi: 3.3, intellectual: 2.5, romance: -2.2, action_and_battle: -0.3, horror: 2.4, child_suitability: -2.8, criminal_intrigue: -1.5, debauchery: -1.2, us_minority_representation: -0.4, water_and_scenery_focus: 2.8, cult_following: 2.7, music_focus: -2.0 },
  },
  {
    id: 'syn-film-04',
    title: 'Synthetic Study 04: Meridian Drift',
    year: 2018,
    synopsis: 'Fixture record combining speculative worlds with kinetic battle choreography.',
    runtime: 141,
    scores: { scifi: 3.5, intellectual: 1.1, romance: -0.8, action_and_battle: 3.2, horror: -0.7, child_suitability: -0.5, criminal_intrigue: 0.4, debauchery: -0.9, us_minority_representation: 0.7, water_and_scenery_focus: 1.4, cult_following: 1.2, music_focus: -1.5 },
  },
  {
    id: 'syn-film-05',
    title: 'Synthetic Study 05: Velvet Ledger',
    year: 2014,
    synopsis: 'Fixture record representing intricate underworld heist and detective suspense.',
    runtime: 134,
    scores: { scifi: -3.4, intellectual: 2.2, romance: -1.1, action_and_battle: 1.6, horror: -0.5, child_suitability: -2.9, criminal_intrigue: 3.7, debauchery: 1.5, us_minority_representation: 0.5, water_and_scenery_focus: -2.2, cult_following: 1.3, music_focus: -2.1 },
  },
  {
    id: 'syn-film-06',
    title: 'Synthetic Study 06: Concrete Alibi',
    year: 2017,
    synopsis: 'Fixture record representing gritty urban crime investigation with high tension.',
    runtime: 121,
    scores: { scifi: -3.5, intellectual: 1.8, romance: -1.8, action_and_battle: 2.1, horror: 0.4, child_suitability: -3.2, criminal_intrigue: 3.5, debauchery: 2.1, us_minority_representation: 1.2, water_and_scenery_focus: -2.5, cult_following: 1.0, music_focus: -2.4 },
  },
  {
    id: 'syn-film-07',
    title: 'Synthetic Study 07: Midnight Syndicate',
    year: 2011,
    synopsis: 'Fixture record representing stylized neo-noir excess and criminal intrigue.',
    runtime: 109,
    scores: { scifi: -3.1, intellectual: 1.5, romance: -0.5, action_and_battle: 1.4, horror: 0.9, child_suitability: -3.6, criminal_intrigue: 3.2, debauchery: 3.4, us_minority_representation: 0.1, water_and_scenery_focus: -2.4, cult_following: 2.8, music_focus: 0.4 },
  },
  {
    id: 'syn-film-08',
    title: 'Synthetic Study 08: Rain on Rue Noir',
    year: 2015,
    synopsis: 'Fixture record representing quiet, demanding character study with understated romance.',
    runtime: 116,
    scores: { scifi: -3.6, intellectual: 3.5, romance: 1.9, action_and_battle: -3.1, horror: -2.4, child_suitability: -1.6, criminal_intrigue: -1.7, debauchery: -0.4, us_minority_representation: -0.8, water_and_scenery_focus: 0.9, cult_following: 1.6, music_focus: 0.2 },
  },
  {
    id: 'syn-film-09',
    title: 'Synthetic Study 09: Autumn Correspondence',
    year: 2020,
    synopsis: 'Fixture record representing literary romantic drama anchored in dialogue and memory.',
    runtime: 104,
    scores: { scifi: -3.7, intellectual: 2.9, romance: 3.1, action_and_battle: -3.3, horror: -3.1, child_suitability: -0.8, criminal_intrigue: -2.8, debauchery: -1.5, us_minority_representation: 0.3, water_and_scenery_focus: 1.6, cult_following: 0.9, music_focus: 0.5 },
  },
  {
    id: 'syn-film-10',
    title: 'Synthetic Study 10: Harbor of Lanterns',
    year: 2022,
    synopsis: 'Fixture record representing luminous coastal romance with rich musical motifs.',
    runtime: 118,
    scores: { scifi: -3.4, intellectual: 0.9, romance: 3.5, action_and_battle: -2.6, horror: -3.5, child_suitability: 1.1, criminal_intrigue: -3.1, debauchery: -2.3, us_minority_representation: 1.4, water_and_scenery_focus: 2.9, cult_following: 0.3, music_focus: 2.7 },
  },
  {
    id: 'syn-film-11',
    title: 'Synthetic Study 11: Brass Quartet Finale',
    year: 2019,
    synopsis: 'Fixture record representing music-driven drama about ensemble devotion.',
    runtime: 110,
    scores: { scifi: -3.6, intellectual: 1.8, romance: 1.4, action_and_battle: -2.7, horror: -3.0, child_suitability: 0.4, criminal_intrigue: -2.6, debauchery: -0.8, us_minority_representation: 2.6, water_and_scenery_focus: -1.1, cult_following: 1.1, music_focus: 3.7 },
  },
  {
    id: 'syn-film-12',
    title: 'Synthetic Study 12: Paper Boat Chorus',
    year: 2023,
    synopsis: 'Fixture record representing joyful family-friendly musical adventure by the sea.',
    runtime: 96,
    scores: { scifi: -2.8, intellectual: -1.6, romance: 1.1, action_and_battle: -1.1, horror: -3.8, child_suitability: 3.8, criminal_intrigue: -3.6, debauchery: -3.8, us_minority_representation: 1.5, water_and_scenery_focus: 3.2, cult_following: -0.6, music_focus: 3.4 },
  },
  {
    id: 'syn-film-13',
    title: 'Synthetic Study 13: Meadow Clockwork',
    year: 2018,
    synopsis: 'Fixture record representing whimsical all-ages fable set in pastoral landscapes.',
    runtime: 99,
    scores: { scifi: -0.6, intellectual: -0.7, romance: 0.2, action_and_battle: -0.9, horror: -3.4, child_suitability: 3.5, criminal_intrigue: -3.3, debauchery: -3.7, us_minority_representation: 0.4, water_and_scenery_focus: 3.4, cult_following: 1.4, music_focus: 1.6 },
  },
  {
    id: 'syn-film-14',
    title: 'Synthetic Study 14: Hollow Bell Tower',
    year: 2020,
    synopsis: 'Fixture record representing slow-burn atmospheric folk horror.',
    runtime: 108,
    scores: { scifi: -2.4, intellectual: 2.6, romance: -2.3, action_and_battle: -1.5, horror: 3.6, child_suitability: -3.7, criminal_intrigue: -0.6, debauchery: 0.8, us_minority_representation: -0.7, water_and_scenery_focus: 1.9, cult_following: 3.1, music_focus: -1.4 },
  },
  {
    id: 'syn-film-15',
    title: 'Synthetic Study 15: Cellar Frequency',
    year: 2021,
    synopsis: 'Fixture record representing claustrophobic supernatural terror.',
    runtime: 95,
    scores: { scifi: -1.5, intellectual: 1.2, romance: -2.8, action_and_battle: -0.4, horror: 3.8, child_suitability: -3.8, criminal_intrigue: 0.3, debauchery: 1.3, us_minority_representation: 0.2, water_and_scenery_focus: -2.9, cult_following: 2.5, music_focus: -2.2 },
  },
  {
    id: 'syn-film-16',
    title: 'Synthetic Study 16: Iron Canyon Crossing',
    year: 2015,
    synopsis: 'Fixture record representing grand outdoor action spectacle and desert chases.',
    runtime: 136,
    scores: { scifi: 0.4, intellectual: -0.4, romance: -1.3, action_and_battle: 3.7, horror: -0.8, child_suitability: -1.2, criminal_intrigue: 0.9, debauchery: -0.3, us_minority_representation: 0.6, water_and_scenery_focus: 3.1, cult_following: 1.8, music_focus: -1.9 },
  },
  {
    id: 'syn-film-17',
    title: 'Synthetic Study 17: Vanguard Horizon',
    year: 2022,
    synopsis: 'Fixture record representing mainstream high-octane action thriller.',
    runtime: 130,
    scores: { scifi: 1.2, intellectual: -1.4, romance: -0.4, action_and_battle: 3.6, horror: -1.4, child_suitability: -0.3, criminal_intrigue: 1.4, debauchery: -0.5, us_minority_representation: 1.1, water_and_scenery_focus: 1.5, cult_following: -1.8, music_focus: -2.1 },
  },
  {
    id: 'syn-film-18',
    title: 'Synthetic Study 18: Neon Carnival 1989',
    year: 2013,
    synopsis: 'Fixture record representing irreverent cult midnight satire with wild excess.',
    runtime: 101,
    scores: { scifi: 0.5, intellectual: 0.8, romance: -0.7, action_and_battle: 0.6, horror: 1.2, child_suitability: -3.7, criminal_intrigue: 1.7, debauchery: 3.7, us_minority_representation: 0.8, water_and_scenery_focus: -1.8, cult_following: 3.6, music_focus: 1.8 },
  },
  {
    id: 'syn-film-19',
    title: 'Synthetic Study 19: Southside Almanac',
    year: 2019,
    synopsis: 'Fixture record representing deeply observed community portrait with intellectual depth.',
    runtime: 122,
    scores: { scifi: -3.7, intellectual: 3.1, romance: 1.2, action_and_battle: -2.8, horror: -2.9, child_suitability: -0.6, criminal_intrigue: -0.9, debauchery: -0.7, us_minority_representation: 3.7, water_and_scenery_focus: 0.2, cult_following: 1.2, music_focus: 1.5 },
  },
  {
    id: 'syn-film-20',
    title: 'Synthetic Study 20: Echoes on 125th',
    year: 2023,
    synopsis: 'Fixture record combining U.S. neighborhood history, romance, and live jazz.',
    runtime: 114,
    scores: { scifi: -3.5, intellectual: 2.3, romance: 2.4, action_and_battle: -2.5, horror: -3.2, child_suitability: 0.2, criminal_intrigue: -1.4, debauchery: -0.3, us_minority_representation: 3.5, water_and_scenery_focus: -0.8, cult_following: 0.8, music_focus: 3.2 },
  },
  {
    id: 'syn-film-21',
    title: 'Synthetic Study 21: Deep Current Archive',
    year: 2017,
    synopsis: 'Fixture record representing meditative ocean voyage and natural wonder.',
    runtime: 107,
    scores: { scifi: -2.1, intellectual: 2.1, romance: -1.4, action_and_battle: -1.2, horror: -1.3, child_suitability: 1.3, criminal_intrigue: -2.9, debauchery: -2.8, us_minority_representation: 0.1, water_and_scenery_focus: 3.8, cult_following: 1.5, music_focus: -0.6 },
  },
  {
    id: 'syn-film-22',
    title: 'Synthetic Study 22: Saltwater Cartography',
    year: 2020,
    synopsis: 'Fixture record representing philosophical maritime adventure.',
    runtime: 125,
    scores: { scifi: -1.4, intellectual: 2.7, romance: -0.8, action_and_battle: 0.4, horror: -0.6, child_suitability: 0.3, criminal_intrigue: -1.8, debauchery: -1.7, us_minority_representation: 0.3, water_and_scenery_focus: 3.5, cult_following: 1.9, music_focus: -0.9 },
  },
  {
    id: 'syn-film-23',
    title: 'Synthetic Study 23: Parallel Parlour',
    year: 2016,
    synopsis: 'Fixture record representing surreal puzzle-box cult cinema.',
    runtime: 103,
    scores: { scifi: 2.2, intellectual: 3.6, romance: 0.3, action_and_battle: -2.2, horror: 1.4, child_suitability: -2.6, criminal_intrigue: 0.6, debauchery: 0.7, us_minority_representation: -0.2, water_and_scenery_focus: -1.3, cult_following: 3.5, music_focus: -0.4 },
  },
  {
    id: 'syn-film-24',
    title: 'Synthetic Study 24: Velvet Voltage',
    year: 2022,
    synopsis: 'Fixture record representing glam-rock cult musical with nocturnal excess.',
    runtime: 111,
    scores: { scifi: -1.2, intellectual: 0.6, romance: 1.3, action_and_battle: -1.1, horror: -0.4, child_suitability: -2.7, criminal_intrigue: -0.9, debauchery: 2.9, us_minority_representation: 0.9, water_and_scenery_focus: -1.9, cult_following: 3.4, music_focus: 3.5 },
  },
  {
    id: 'syn-film-25',
    title: 'Synthetic Study 25: Afternoon on Pier Four',
    year: 2021,
    synopsis: 'Fixture record representing accessible comedic romance with coastal scenery.',
    runtime: 98,
    scores: { scifi: -3.5, intellectual: -1.3, romance: 3.2, action_and_battle: -2.1, horror: -3.6, child_suitability: 1.9, criminal_intrigue: -2.9, debauchery: -1.9, us_minority_representation: 1.1, water_and_scenery_focus: 2.2, cult_following: -1.2, music_focus: 0.7 },
  },
  {
    id: 'syn-film-26',
    title: 'Synthetic Study 26: Clocktower Gambit',
    year: 2018,
    synopsis: 'Fixture record representing stylish caper balancing action and clever plotting.',
    runtime: 117,
    scores: { scifi: -2.1, intellectual: 1.3, romance: 0.4, action_and_battle: 2.5, horror: -1.8, child_suitability: -0.9, criminal_intrigue: 3.1, debauchery: 0.5, us_minority_representation: 0.8, water_and_scenery_focus: -0.4, cult_following: 0.4, music_focus: -1.3 },
  },
  {
    id: 'syn-film-27',
    title: 'Synthetic Study 27: Starlight Automaton',
    year: 2020,
    synopsis: 'Fixture record representing heartwarming family sci-fi adventure.',
    runtime: 102,
    scores: { scifi: 2.8, intellectual: -0.9, romance: -0.5, action_and_battle: 1.3, horror: -3.3, child_suitability: 3.4, criminal_intrigue: -2.8, debauchery: -3.6, us_minority_representation: 0.9, water_and_scenery_focus: 1.9, cult_following: 0.2, music_focus: 0.4 },
  },
  {
    id: 'syn-film-28',
    title: 'Synthetic Study 28: Red Velvet Corridor',
    year: 2015,
    synopsis: 'Fixture record representing transgressive psychological horror with arthouse rigor.',
    runtime: 115,
    scores: { scifi: -1.8, intellectual: 3.0, romance: -0.9, action_and_battle: -1.6, horror: 3.2, child_suitability: -3.9, criminal_intrigue: 1.2, debauchery: 2.8, us_minority_representation: -0.3, water_and_scenery_focus: -1.7, cult_following: 3.2, music_focus: -0.8 },
  },
  {
    id: 'syn-film-29',
    title: 'Synthetic Study 29: Unfinished Archive Reel (Partial Scores)',
    year: 2012,
    synopsis: 'Fixture record intentionally missing 5 dimension scores to verify honest unknown-data handling.',
    runtime: 91,
    scores: { scifi: 2.9, intellectual: 2.8, romance: null, action_and_battle: -1.7, horror: null, child_suitability: null, criminal_intrigue: -1.8, debauchery: null, us_minority_representation: 0.0, water_and_scenery_focus: 2.1, cult_following: 2.3, music_focus: null },
  },
  {
    id: 'syn-film-30',
    title: 'Synthetic Study 30: Fragile Nitrate Print (Sparse Scores)',
    year: 1994,
    synopsis: 'Fixture record intentionally missing 8 dimension scores to verify insufficient-data gating.',
    runtime: 84,
    scores: { scifi: -3.2, intellectual: 2.4, romance: null, action_and_battle: null, horror: null, child_suitability: null, criminal_intrigue: null, debauchery: null, us_minority_representation: null, water_and_scenery_focus: 1.4, cult_following: 2.9, music_focus: null },
  },
];

const SYNTHETIC_SERIES: readonly RawSyntheticItem[] = [
  {
    id: 'syn-series-01',
    title: 'Synthetic Series 01: Precinct Geometry',
    year: 2020,
    synopsis: 'Synthetic TV fixture: critically acclaimed grounded crime drama.',
    runtime: 55,
    scores: { critical_acclaim: 3.7, child_suitability: -3.3, sci_fi_elements: -3.5, fantasy_elements: -3.6, action_and_adventure: 1.4, crime_focus: 3.8, comedy: -2.4, animation_and_cgi: -3.4, documentary_realism: 1.6, asian_influence: -1.2, feminist_elements: 0.5, us_minority_representation: 2.4 },
  },
  {
    id: 'syn-series-02',
    title: 'Synthetic Series 02: Outer Rim Protocol',
    year: 2022,
    synopsis: 'Synthetic TV fixture: acclaimed speculative sci-fi ensemble drama.',
    runtime: 52,
    scores: { critical_acclaim: 3.2, child_suitability: -1.9, sci_fi_elements: 3.7, fantasy_elements: -0.4, action_and_adventure: 2.2, crime_focus: 0.4, comedy: -1.5, animation_and_cgi: 0.8, documentary_realism: -2.3, asian_influence: 0.4, feminist_elements: 1.4, us_minority_representation: 1.2 },
  },
  {
    id: 'syn-series-03',
    title: 'Synthetic Series 03: Paper Crane Atelier',
    year: 2021,
    synopsis: 'Synthetic TV fixture: warm animated fantasy with Asian artistic influence.',
    runtime: 24,
    scores: { critical_acclaim: 2.9, child_suitability: 2.6, sci_fi_elements: -1.2, fantasy_elements: 3.4, action_and_adventure: 1.3, crime_focus: -2.8, comedy: 1.6, animation_and_cgi: 3.8, documentary_realism: -3.5, asian_influence: 3.6, feminist_elements: 1.5, us_minority_representation: -1.8 },
  },
  {
    id: 'syn-series-04',
    title: 'Synthetic Series 04: Municipal Desk',
    year: 2019,
    synopsis: 'Synthetic TV fixture: mockumentary workplace ensemble comedy.',
    runtime: 22,
    scores: { critical_acclaim: 2.6, child_suitability: 0.8, sci_fi_elements: -3.6, fantasy_elements: -3.5, action_and_adventure: -2.4, crime_focus: -2.5, comedy: 3.7, animation_and_cgi: -3.6, documentary_realism: 1.8, asian_influence: -0.5, feminist_elements: 1.7, us_minority_representation: 1.9 },
  },
  {
    id: 'syn-series-05',
    title: 'Synthetic Series 05: Deep Ocean Dispatches',
    year: 2023,
    synopsis: 'Synthetic TV fixture: family-friendly natural-history documentary series.',
    runtime: 48,
    scores: { critical_acclaim: 3.4, child_suitability: 3.5, sci_fi_elements: -3.2, fantasy_elements: -3.7, action_and_adventure: 0.2, crime_focus: -3.6, comedy: -2.1, animation_and_cgi: -2.9, documentary_realism: 3.9, asian_influence: 0.3, feminist_elements: 0.0, us_minority_representation: -0.4 },
  },
  {
    id: 'syn-series-06',
    title: 'Synthetic Series 06: Harbor Syndicate',
    year: 2018,
    synopsis: 'Synthetic TV fixture: intense crime thriller with moral ambiguity.',
    runtime: 58,
    scores: { critical_acclaim: 3.1, child_suitability: -3.5, sci_fi_elements: -3.4, fantasy_elements: -3.5, action_and_adventure: 1.8, crime_focus: 3.6, comedy: -2.6, animation_and_cgi: -3.5, documentary_realism: 0.9, asian_influence: -0.9, feminist_elements: 0.3, us_minority_representation: 1.6 },
  },
];

export class SyntheticFixtureProvider implements CatalogProvider {
  readonly name = 'SyntheticFixtureProvider';

  async load(domain: ContentDomain): Promise<CatalogSnapshot> {
    const raw = domain === 'series' ? SYNTHETIC_SERIES : SYNTHETIC_FILMS;
    const items: ContentRecord[] = raw.map((r) => ({
      id: r.id,
      kind: domain,
      domain,
      canonicalTitle: `${r.title} (${r.year})`,
      displayTitle: r.title,
      releaseYear: r.year,
      subtitle: `${r.year} · Synthetic test fixture`,
      synopsis: r.synopsis,
      runtimeMinutes: r.runtime,
      language: 'en',
      posterUrl: null,
      posterAttribution: null,
      externalIds: {},
      scores: r.scores,
      provenance: {
        provider: this.name,
        datasetVersion: SYNTHETIC_FILM_DATASET_VERSION,
        synthetic: true,
      },
    }));

    return {
      domain,
      totalAvailableRemote: items.length,
      items,
      provenance: {
        provider: this.name,
        datasetVersion: SYNTHETIC_FILM_DATASET_VERSION,
        retrievedAt: '2026-12-08T00:00:00.000Z',
        sourceUrl: 'local://synthetic-fixtures',
        synthetic: true,
        attribution: 'Synthetic test fixtures generated for FILMANIA development and CI.',
        estimateDisclosure:
          'Synthetic fixture mode active: titles and scores are clearly marked test data, not real film records.',
      },
    };
  }
}
