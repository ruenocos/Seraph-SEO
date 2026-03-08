import { scoreGsc, type GscScoreInput } from './gsc';
import { scoreMeta, type MetaScoreInput } from './meta';
import { scoreStructure, type StructureScoreInput } from './structure';
import { scoreTechnical, type TechnicalScoreInput } from './technical';
import { scoreLinking, type LinkingScoreInput } from './linking';

export interface ScoringInput {
  gsc: GscScoreInput;
  meta: MetaScoreInput;
  structure: StructureScoreInput;
  technical: TechnicalScoreInput;
  linking: LinkingScoreInput;
}

export interface ScoringResult {
  total: number;
  gsc: number;
  meta: number;
  structure: number;
  technical: number;
  linking: number;
}

export function scoreAll(input: ScoringInput): ScoringResult {
  const gsc = scoreGsc(input.gsc);
  const meta = scoreMeta(input.meta);
  const structure = scoreStructure(input.structure);
  const technical = scoreTechnical(input.technical);
  const linking = scoreLinking(input.linking);

  return {
    total: gsc + meta + structure + technical + linking,
    gsc,
    meta,
    structure,
    technical,
    linking,
  };
}

// Re-export individual scorers for self-verification use
export { scoreGsc, scoreMeta, scoreStructure, scoreTechnical, scoreLinking };
export type { GscScoreInput, MetaScoreInput, StructureScoreInput, TechnicalScoreInput, LinkingScoreInput };
