import { describe, expect, it } from 'vitest';
import { DecisionDetailSchema, type DecisionDetail } from '../shared/api';
import detailFixture from '../shared/fixtures/api/decision_detail.json';
import {
  buildComparisonMarkdown,
  comparisonItems,
  getSharedItems,
  missingComparisonValue,
} from '../apps/web/lib/decision-comparison';

const decision = DecisionDetailSchema.parse(detailFixture);

describe('Decision Comparison Studio report data', () => {
  it('exports actual recovered decision fields and source links', () => {
    const markdown = buildComparisonMarkdown([decision, { ...decision, id: 13 }]);

    expect(markdown).toContain('# Decision Comparison');
    expect(markdown).toContain('Same across all decisions (accepted)');
    expect(markdown).toContain('Retain cgi with community maintainers');
    expect(markdown).toContain('Security vulnerabilities in multipart parsing');
    expect(markdown).toContain('Requires modern multipart parsing outside the standard library');
    expect(markdown).toContain('Lib/cgi.py');
    expect(markdown).toContain(
      '[PEP 594: Removing dead batteries from the standard library](https://discuss.python.org/t/pep-594-removing-dead-batteries/1932)',
    );
    expect(markdown).toContain('/decisions/12');
  });

  it('calls out missing evidence, alternatives, constraints and files', () => {
    const withoutDetails: DecisionDetail = {
      ...decision,
      decisionEvidence: [],
      alternatives: [],
      files: [],
    };
    const markdown = buildComparisonMarkdown([withoutDetails, { ...withoutDetails, id: 14 }]);

    expect(markdown).toContain('no evidence documented');
    expect(markdown).toContain(missingComparisonValue);
    expect(comparisonItems(withoutDetails)).toEqual({
      acceptedAlternatives: [],
      rejectedAlternatives: [],
      constraints: [],
      files: [],
    });
  });

  it('marks only values present in every compared record as shared', () => {
    const second = { ...decision, files: [{ ...decision.files[0], path: 'Other/path.py' }] };
    const third = { ...decision, files: [{ ...decision.files[0], path: 'lib/cgi.py' }] };

    expect(
      getSharedItems([decision, second], (item) => item.files.map((file) => file.path)),
    ).toEqual([]);
    expect(
      getSharedItems([decision, third], (item) => item.files.map((file) => file.path)),
    ).toEqual(['Lib/cgi.py']);
  });

  it('explicitly identifies rejected alternatives without a recorded reason', () => {
    const noReason: DecisionDetail = {
      ...decision,
      alternatives: decision.alternatives.map((alternative) => ({ ...alternative, reason: null })),
    };

    expect(comparisonItems(noReason).rejectedAlternatives[0]).toContain(
      `Rejection reason: ${missingComparisonValue}`,
    );
    expect(buildComparisonMarkdown([noReason, { ...noReason, id: 15 }])).toContain(
      `Rejection reason: ${missingComparisonValue}`,
    );
  });
});
