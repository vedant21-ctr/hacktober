import type { DecisionDetail } from '@decisionvault/shared/api';

const missing = 'Not documented in the recovered record.';

function formatList(items: string[]): string {
  return items.length ? items.map((item) => `- ${item}`).join('\n') : `- ${missing}`;
}

function alternativeItems(decision: DecisionDetail, outcome: 'chosen' | 'rejected'): string[] {
  return decision.alternatives
    .filter((alternative) => alternative.outcome === outcome)
    .map((alternative) =>
      outcome === 'rejected' && alternative.reason
        ? `${alternative.name} - Rejection reason: ${alternative.reason}`
        : outcome === 'rejected'
          ? `${alternative.name} - Rejection reason: ${missing}`
          : alternative.name,
    );
}

function conditionItems(decision: DecisionDetail): string[] {
  return decision.alternatives.flatMap((alternative) =>
    alternative.conditions.map((condition) => condition.text),
  );
}

function fileItems(decision: DecisionDetail): string[] {
  return decision.files.map((file) => file.currentPath || file.path);
}

function sharedItems(
  decisions: DecisionDetail[],
  getItems: (decision: DecisionDetail) => string[],
) {
  if (decisions.length < 2) return [];
  const normalized = decisions.map(
    (decision) => new Set(getItems(decision).map((item) => item.trim().toLocaleLowerCase())),
  );
  return getItems(decisions[0]).filter((item, index, items) => {
    const key = item.trim().toLocaleLowerCase();
    return (
      items.findIndex((candidate) => candidate.trim().toLocaleLowerCase() === key) === index &&
      normalized.slice(1).every((set) => set.has(key))
    );
  });
}

export function buildComparisonMarkdown(decisions: DecisionDetail[]): string {
  const lines = [
    '# Decision Comparison',
    '',
    `Compared ${decisions.length} recovered decision${decisions.length === 1 ? '' : 's'}.`,
    '',
    'This report contains recovered record data only. Missing information is explicitly identified; no architectural conclusions are inferred.',
    '',
    '## Comparison highlights',
    '',
  ];

  const statuses = new Set(decisions.map((decision) => decision.status));
  lines.push(
    `- Status: ${statuses.size === 1 ? `Same across all decisions (${decisions[0].status}).` : `Different (${decisions.map((decision) => decision.status).join(', ')}).`}`,
  );
  for (const [label, getter] of [
    ['Accepted alternatives', (decision: DecisionDetail) => alternativeItems(decision, 'chosen')],
    ['Rejected alternatives', (decision: DecisionDetail) => alternativeItems(decision, 'rejected')],
    ['Technical constraints', conditionItems],
    ['Linked code files', fileItems],
  ] as const) {
    const common = sharedItems(decisions, getter);
    lines.push(
      `- Shared ${label.toLocaleLowerCase()}: ${common.length ? common.join('; ') : 'None documented.'}`,
    );
  }

  decisions.forEach((decision, index) => {
    const evidence = [
      ...decision.decisionEvidence,
      ...decision.alternatives.flatMap((alternative) => alternative.evidence),
    ];
    const verifiedCount = evidence.filter((item) => item.verified).length;
    const unverifiedCount = evidence.length - verifiedCount;

    lines.push(
      '',
      `## Decision ${index + 1}: ${decision.title}`,
      '',
      `- Status: ${decision.status}`,
      `- Lifecycle: ${decision.lifecycle}`,
      `- Confidence: ${Math.round(decision.confidence * 100)}%`,
      `- Evidence verification: ${Math.round(decision.verifiedRatio * 100)}% (${verifiedCount} verified, ${unverifiedCount} unverified${evidence.length ? '' : '; no evidence documented'})`,
      `- Complete decision details: /decisions/${decision.id}`,
      `- Original source discussion: [${decision.sourceTitle}](${decision.sourceUrl})`,
      '',
      '### Accepted alternatives',
      '',
      formatList(alternativeItems(decision, 'chosen')),
      '',
      '### Rejected alternatives and reasons',
      '',
      formatList(alternativeItems(decision, 'rejected')),
      '',
      '### Technical constraints',
      '',
      formatList(conditionItems(decision)),
      '',
      '### Linked code files',
      '',
      formatList(fileItems(decision)),
    );
  });

  return `${lines.join('\n')}\n`;
}

export function getSharedItems(
  decisions: DecisionDetail[],
  getItems: (decision: DecisionDetail) => string[],
) {
  return sharedItems(decisions, getItems);
}

export function comparisonItems(decision: DecisionDetail) {
  return {
    acceptedAlternatives: alternativeItems(decision, 'chosen'),
    rejectedAlternatives: alternativeItems(decision, 'rejected'),
    constraints: conditionItems(decision),
    files: fileItems(decision),
  };
}

export { missing as missingComparisonValue };
