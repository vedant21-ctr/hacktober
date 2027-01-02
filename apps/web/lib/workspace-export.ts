import type { DecisionDetail } from '@decisionvault/shared/api';
import type { PersonalDecisionNote } from './workspace-store';

export function buildWorkspaceJson(decisions: DecisionDetail[], notes: PersonalDecisionNote[]) {
  return {
    exportedAt: new Date().toISOString(),
    decisions,
    personalNotes: notes.map((note) => ({ ...note })),
  };
}

function listOrMissing(items: string[]): string {
  return items.length ? items.map((item) => `- ${item}`).join('\n') : '- Not documented.';
}

export function buildWorkspaceMarkdown(
  decisions: DecisionDetail[],
  notes: PersonalDecisionNote[],
): string {
  const sections = [
    '# My Workspace Export',
    '',
    'This browser-local export contains recovered decision data and personal notes in separate sections.',
    '',
  ];

  for (const decision of decisions) {
    const accepted = decision.alternatives
      .filter((alternative) => alternative.outcome === 'chosen')
      .map(
        (alternative) =>
          `${alternative.name}${alternative.description ? `: ${alternative.description}` : ''}`,
      );
    const rejected = decision.alternatives
      .filter((alternative) => alternative.outcome === 'rejected')
      .map(
        (alternative) =>
          `${alternative.name}${alternative.reason ? ` - Rejection reason: ${alternative.reason}` : ' - Rejection reason: Not documented.'}`,
      );
    const constraints = decision.alternatives.flatMap((alternative) =>
      alternative.conditions.map((condition) => condition.text),
    );
    const files = decision.files.map((file) => file.currentPath || file.path);
    const evidence = [
      ...decision.decisionEvidence,
      ...decision.alternatives.flatMap((alternative) => alternative.evidence),
    ];
    const decisionNotes = notes.filter((note) => note.decisionId === decision.id);

    sections.push(
      `## ${decision.title}`,
      '',
      `- Decision ID: ${decision.id}`,
      `- Status: ${decision.status}`,
      `- Lifecycle: ${decision.lifecycle}`,
      `- Confidence: ${Math.round(decision.confidence * 100)}%`,
      `- Evidence verified: ${Math.round(decision.verifiedRatio * 100)}%`,
      `- Source discussion: [${decision.sourceTitle}](${decision.sourceUrl})`,
      '',
      '### Recovered summary',
      '',
      decision.summary || 'Not documented.',
      '',
      '### Accepted alternatives',
      '',
      listOrMissing(accepted),
      '',
      '### Rejected alternatives and reasons',
      '',
      listOrMissing(rejected),
      '',
      '### Technical constraints',
      '',
      listOrMissing(constraints),
      '',
      '### Linked code files',
      '',
      listOrMissing(files),
      '',
      '### Recovered evidence',
      '',
      evidence.length
        ? evidence
            .map(
              (item) =>
                `- ${item.verified ? 'Verified' : 'Unverified'} (${item.method}): “${item.quote}” ([source](${item.url}))`,
            )
            .join('\n')
        : '- Not documented.',
      '',
      '### Personal notes (browser-local; not part of the recovered decision)',
      '',
      decisionNotes.length
        ? decisionNotes.map((note) => `- ${note.body.replace(/\n/g, '\n  ')}`).join('\n')
        : '- No personal notes.',
      '',
    );
  }

  const exportedDecisionIds = new Set(decisions.map((decision) => decision.id));
  const notesForOtherDecisions = notes.filter((note) => !exportedDecisionIds.has(note.decisionId));
  if (notesForOtherDecisions.length) {
    sections.push(
      '## Personal notes for decisions not in saved items',
      '',
      ...notesForOtherDecisions.map(
        (note) => `- Decision #${note.decisionId}: ${note.body.replace(/\n/g, '\n  ')}`,
      ),
      '',
    );
  }

  return `${sections.join('\n').trimEnd()}\n`;
}
