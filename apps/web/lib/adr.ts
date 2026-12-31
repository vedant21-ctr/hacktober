import type { DecisionDetail, Evidence } from '@decisionvault/shared/api';

export const adrSections = [
  { id: 'context', label: 'Context and problem statement' },
  { id: 'decision', label: 'Decision and chosen approach' },
  { id: 'alternatives', label: 'Alternatives considered' },
  { id: 'consequences', label: 'Consequences and trade-offs' },
  { id: 'constraints', label: 'Technical constraints' },
  { id: 'files', label: 'Related code files' },
  { id: 'confidence', label: 'Confidence score' },
  { id: 'evidence', label: 'Supporting evidence' },
] as const;

export type AdrSection = (typeof adrSections)[number]['id'];

export interface AdrJsonDocument {
  format: 'decisionvault-adr-v1';
  adrId: string;
  decisionId: number;
  title: string;
  status: DecisionDetail['status'];
  date: string | null;
  source: { title: string; url: string };
  confidence: number;
  markdown: string;
  alternatives: DecisionDetail['alternatives'];
  constraints: DecisionDetail['alternatives'][number]['conditions'];
  files: DecisionDetail['files'];
  verifiedEvidence: Evidence[];
  unverifiedEvidence: Evidence[];
}

export function adrIdForDecision(decisionId: number): string {
  return `ADR-${String(decisionId).padStart(4, '0')}`;
}

export function adrDate(decision: DecisionDetail): string | null {
  const decisionEvents = decision.events
    .filter((event) => event.type === 'decided')
    .sort((a, b) => a.at.localeCompare(b.at));
  return decisionEvents.at(-1)?.at.slice(0, 10) ?? null;
}

export function adrFilename(decisionId: number, title: string, extension: 'md' | 'pdf' | 'json') {
  const slug =
    title
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 64)
      .replace(/-$/g, '') || 'architecture-decision';
  return `${adrIdForDecision(decisionId)}-${slug}.${extension}`;
}

function evidenceReference(evidenceId: number) {
  return `[E-${String(evidenceId).padStart(4, '0')}]`;
}

function allEvidence(decision: DecisionDetail): Evidence[] {
  return [
    ...decision.decisionEvidence,
    ...decision.alternatives.flatMap((alternative) => alternative.evidence),
  ];
}

function evidenceMarkdown(evidence: Evidence, verified: boolean) {
  const method =
    evidence.method === 'normalized_exact'
      ? 'exact match'
      : evidence.method === 'fuzzy'
        ? 'approximate match'
        : 'unverified';
  return [
    `#### ${evidenceReference(evidence.id)} ${verified ? 'Verified' : 'Unverified'} evidence`,
    '',
    `> ${evidence.quote.replace(/\n/g, '\n> ')}`,
    '',
    `- Verification: ${verified ? `Verified · ${method} · ${Math.round(evidence.score * 100)}% match` : `Unverified · ${method}`}`,
    `- Author: ${evidence.author} (${evidence.role})`,
    `- Recorded: ${evidence.at.slice(0, 10)}`,
    `- Source: [Open original discussion](${evidence.url})`,
  ].join('\n');
}

export function buildAdrMarkdown(
  decision: DecisionDetail,
  title: string,
  sections: ReadonlySet<AdrSection>,
): string {
  const date = adrDate(decision);
  const chosen = decision.alternatives.filter((alternative) => alternative.outcome === 'chosen');
  const rejected = decision.alternatives.filter(
    (alternative) => alternative.outcome === 'rejected',
  );
  const open = decision.alternatives.filter((alternative) => alternative.outcome === 'open');
  const evidence = allEvidence(decision);
  const verified = evidence.filter((item) => item.verified);
  const unverified = evidence.filter((item) => !item.verified);
  const lines = [
    `# ${adrIdForDecision(decision.id)}: ${title.trim() || decision.title}`,
    '',
    `- **Status:** ${decision.status}`,
    `- **Date:** ${date || 'Not documented in the recovered record'}`,
    `- **Recovered decision:** [#${decision.id} — ${decision.title}](/decisions/${decision.id})`,
    `- **Original discussion:** [${decision.sourceTitle}](${decision.sourceUrl})`,
  ];

  if (sections.has('context')) {
    lines.push(
      '',
      '## Context and problem statement',
      '',
      `> **Recovered summary — generated from extracted decision data; not a verbatim source statement.**`,
      `> ${decision.summary.replace(/\n/g, '\n> ') || 'Context is not documented in the recovered record.'}`,
    );
  }

  if (sections.has('decision')) {
    lines.push('', '## Decision', '');
    if (chosen.length) {
      lines.push(
        `The recovered record marks the decision as **${decision.status}** and identifies the following chosen approach:`,
      );
      for (const alternative of chosen) {
        lines.push('', `### ${alternative.name}`);
        if (alternative.description) lines.push('', alternative.description);
        if (alternative.reason)
          lines.push(
            '',
            `**Recovered rationale — not separately evidence-verified:** ${alternative.reason}`,
          );
      }
    } else {
      lines.push(
        `The recovered record has status **${decision.status}**, but does not identify a chosen alternative.`,
      );
    }
  }

  if (sections.has('alternatives')) {
    lines.push('', '## Alternatives considered', '');
    lines.push(
      'Alternatives and rationales below are extracted from the recovered record; consult linked source evidence for verification.',
    );
    if (!decision.alternatives.length) {
      lines.push('No alternatives are documented in the recovered record.');
    } else {
      for (const [label, alternatives] of [
        ['Chosen', chosen],
        ['Rejected', rejected],
        ['Open', open],
      ] as const) {
        if (!alternatives.length) continue;
        lines.push('', `### ${label}`);
        for (const alternative of alternatives) {
          lines.push(
            '',
            `- **${alternative.name}:** ${alternative.description || 'Description not documented.'}`,
          );
          if (label === 'Rejected') {
            lines.push(`  - Reason: ${alternative.reason || 'Rejection reason not documented.'}`);
            if (alternative.reasonCategory)
              lines.push(`  - Reason category: ${alternative.reasonCategory}`);
          }
        }
      }
    }
  }

  if (sections.has('consequences')) {
    lines.push(
      '',
      '## Consequences and trade-offs',
      '',
      'Consequences and trade-offs are not separately documented in the recovered decision record.',
    );
  }

  if (sections.has('constraints')) {
    const conditions = decision.alternatives.flatMap((alternative) =>
      alternative.conditions.map((condition) => ({ alternative: alternative.name, condition })),
    );
    lines.push('', '## Technical constraints', '');
    if (!conditions.length) {
      lines.push('No technical constraints are documented in the recovered record.');
    } else {
      lines.push(
        'Recovered conditions are listed as extracted; they are not evidence-verified unless supported in the evidence section.',
        '',
      );
      for (const { alternative, condition } of conditions) {
        const probeValue = condition.probeValue ? ` · value: \`${condition.probeValue}\`` : '';
        lines.push(
          `- **${condition.kind} · ${alternative}:** ${condition.text} (probe: \`${condition.probe}\`${probeValue})`,
        );
      }
    }
  }

  if (sections.has('files')) {
    lines.push('', '## Related code files', '');
    if (!decision.files.length) {
      lines.push('No related code files are documented in the recovered record.');
    } else {
      for (const file of decision.files) {
        const path = file.currentPath || file.path;
        const evidenceRef = file.evidenceId ? ` · ${evidenceReference(file.evidenceId)}` : '';
        lines.push(
          `- \`${path}\` · ${file.linkKind}${evidenceRef}${file.basis ? ` — ${file.basis}` : ''}`,
        );
      }
    }
  }

  if (sections.has('confidence')) {
    lines.push(
      '',
      '## Confidence',
      '',
      `**${Math.round(decision.confidence * 100)}%** (computed in the recovered record).`,
    );
  }

  if (sections.has('evidence')) {
    lines.push('', '## Supporting evidence', '');
    lines.push(
      'Verification badges reflect the stored Evidence Lock result. Extracted summaries and conditions above are not verbatim quotations.',
    );
    if (verified.length) {
      lines.push(
        '',
        '### Verified quotations',
        '',
        ...verified.map((item) => evidenceMarkdown(item, true)),
      );
    } else {
      lines.push('', 'No verified supporting quotations are documented for this decision.');
    }
    if (unverified.length) {
      lines.push(
        '',
        '### Unverified claims',
        '',
        ...unverified.map((item) => evidenceMarkdown(item, false)),
      );
    }
  }

  lines.push(
    '',
    '---',
    '',
    `Generated deterministically by DecisionVault ADR Studio from recovered decision #${decision.id}.`,
  );
  return `${lines.join('\n').trim()}\n`;
}

export function buildAdrJson(
  decision: DecisionDetail,
  markdown: string,
  title = decision.title,
): AdrJsonDocument {
  const evidence = allEvidence(decision);
  return {
    format: 'decisionvault-adr-v1',
    adrId: adrIdForDecision(decision.id),
    decisionId: decision.id,
    title,
    status: decision.status,
    date: adrDate(decision),
    source: { title: decision.sourceTitle, url: decision.sourceUrl },
    confidence: decision.confidence,
    markdown,
    alternatives: decision.alternatives,
    constraints: decision.alternatives.flatMap((alternative) => alternative.conditions),
    files: decision.files,
    verifiedEvidence: evidence.filter((item) => item.verified),
    unverifiedEvidence: evidence.filter((item) => !item.verified),
  };
}
