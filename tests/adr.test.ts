import { describe, expect, it } from 'vitest';
import { DecisionDetailSchema, type DecisionDetail } from '@decisionvault/shared/api';
import detailFixture from '../shared/fixtures/api/decision_detail.json';
import {
  adrDate,
  adrFilename,
  adrIdForDecision,
  buildAdrJson,
  buildAdrMarkdown,
  type AdrSection,
} from '../apps/web/lib/adr';
import { createAdrPdf } from '../apps/web/lib/adr-pdf';

const decision = DecisionDetailSchema.parse(detailFixture);
const sections = new Set<AdrSection>([
  'context',
  'decision',
  'alternatives',
  'consequences',
  'constraints',
  'files',
  'confidence',
  'evidence',
]);

describe('ADR document generation', () => {
  it('creates deterministic ADR identifiers, dates, filenames, and source-linked Markdown', () => {
    expect(adrIdForDecision(decision.id)).toBe('ADR-0012');
    expect(adrDate(decision)).toBe('2021-03-12');
    expect(adrFilename(1, 'Database architecture', 'md')).toBe('ADR-0001-database-architecture.md');

    const markdown = buildAdrMarkdown(decision, 'Database architecture', sections);
    expect(markdown).toContain('# ADR-0012: Database architecture');
    expect(markdown).toContain('Retain cgi with community maintainers');
    expect(markdown).toContain('Reason: Security vulnerabilities');
    expect(markdown).toContain(
      'Alternatives and rationales below are extracted from the recovered record',
    );
    expect(markdown).toContain('Verified quotations');
    expect(markdown).toContain(
      'https://discuss.python.org/t/pep-594-removing-dead-batteries/1932/25',
    );
    expect(markdown).toContain('Consequences and trade-offs are not separately documented');
    expect(markdown).toContain('Lib/cgi.py');
  });

  it('clearly reports missing evidence and dates instead of inventing them', () => {
    const withoutEvidence = DecisionDetailSchema.parse({
      ...decision,
      decisionEvidence: [],
      alternatives: decision.alternatives.map((alternative) => ({
        ...alternative,
        evidence: [],
      })),
      events: [],
      files: [],
    }) satisfies DecisionDetail;
    const markdown = buildAdrMarkdown(withoutEvidence, withoutEvidence.title, sections);

    expect(adrDate(withoutEvidence)).toBeNull();
    expect(markdown).toContain('Not documented in the recovered record');
    expect(markdown).toContain('No verified supporting quotations are documented');
    expect(markdown).not.toContain('### Verified quotations');
    expect(markdown).toContain('No related code files are documented');
    expect(
      adrDate(
        DecisionDetailSchema.parse({
          ...withoutEvidence,
          events: [{ type: 'proposed', at: '2025-01-01T00:00:00.000Z', url: decision.sourceUrl }],
        }),
      ),
    ).toBeNull();
  });

  it('keeps unverified claims distinct and includes edited Markdown in JSON exports', () => {
    const unverified = DecisionDetailSchema.parse({
      ...decision,
      decisionEvidence: decision.decisionEvidence.map((item) => ({
        ...item,
        verified: false,
        method: 'none',
      })),
      alternatives: decision.alternatives.map((alternative) => ({
        ...alternative,
        evidence: alternative.evidence.map((item) => ({
          ...item,
          verified: false,
          method: 'none',
        })),
      })),
    });
    const markdown = buildAdrMarkdown(unverified, 'Edited title', sections);
    const json = buildAdrJson(unverified, `${markdown}\nUser edit`, 'Edited title');

    expect(markdown).toContain('### Unverified claims');
    expect(markdown).not.toContain('### Verified quotations');
    expect(json.title).toBe('Edited title');
    expect(json.markdown).toContain('User edit');
    expect(json.verifiedEvidence).toHaveLength(0);
    expect(json.unverifiedEvidence.length).toBeGreaterThan(0);
    expect(json.source.url).toBe(unverified.sourceUrl);
  });

  it('exports a valid multi-page-capable PDF blob', async () => {
    const markdown = buildAdrMarkdown(decision, decision.title, sections);
    const blob = createAdrPdf(markdown);

    expect(blob.type).toBe('application/pdf');
    expect(blob.size).toBeGreaterThan(1000);
    expect(await blob.slice(0, 5).text()).toBe('%PDF-');
  });
});
