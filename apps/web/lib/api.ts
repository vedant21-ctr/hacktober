import {
  AskRequest,
  AskResponse,
  AskResponseSchema,
  BenchmarkCasesResponse,
  BenchmarkCasesResponseSchema,
  BenchmarkConfirmRequest,
  BenchmarkConfirmResponse,
  BenchmarkConfirmResponseSchema,
  BenchmarkRun,
  BenchmarkRunRequest,
  BenchmarkRunAcceptedResponse,
  BenchmarkRunAcceptedResponseSchema,
  BenchmarkRunSchema,
  CodeTreeResponse,
  CodeTreeResponseSchema,
  CodeWhyResponse,
  CodeWhyResponseSchema,
  DemoResetResponse,
  DemoResetResponseSchema,
  DemoSeedResponse,
  DemoSeedResponseSchema,
  DemoStatusResponse,
  DemoStatusResponseSchema,
  DecisionsQuery,
  DecisionsResponse,
  DecisionsResponseSchema,
  DecisionDetail,
  DecisionDetailSchema,
  ExtractRequest,
  ImportRequest,
  Job,
  JobAcceptedResponse,
  JobAcceptedResponseSchema,
  JobSchema,
  OverviewQuery,
  OverviewResponse,
  OverviewResponseSchema,
  PriorArtReport,
  PriorArtReportSchema,
  PriorArtRequest,
  RadarRecheckRequest,
  RadarResponse,
  RadarResponseSchema,
  RelationshipsResponse,
  RelationshipsResponseSchema,
  RepositoriesResponse,
  RepositoriesResponseSchema,
  SourceDetailResponse,
  SourceDetailResponseSchema,
  StatusResponse,
  StatusResponseSchema,
  TimelineResponse,
  TimelineResponseSchema,
} from '@decisionvault/shared/api';

// Optional fixtures for offline contract verification mode
import statusFixture from '../../../shared/fixtures/api/status.json';
import repositoriesFixture from '../../../shared/fixtures/api/repositories.json';
import overviewFixture from '../../../shared/fixtures/api/overview.json';
import decisionsListFixture from '../../../shared/fixtures/api/decisions_list.json';
import decisionDetailFixture from '../../../shared/fixtures/api/decision_detail.json';
import priorArtReportFixture from '../../../shared/fixtures/api/prior_art_report.json';

export class ApiClientError extends Error {
  public status: number;
  public code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

export class ApiNotImplementedError extends ApiClientError {
  constructor(message = 'This endpoint is scheduled for Phase 2 implementation.') {
    super(501, 'NOT_IMPLEMENTED', message);
    this.name = 'ApiNotImplementedError';
  }
}

const isMockMode = typeof process !== 'undefined' && process.env.NEXT_PUBLIC_API_MODE === 'mock';

function getBaseUrl(): string {
  if (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '');
  }
  return '';
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${getBaseUrl()}${path}`;
  let response: Response;

  try {
    response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
    });
  } catch (err) {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      err instanceof Error ? err.message : 'Network request failed',
    );
  }

  const text = await response.text();
  let json: unknown;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    throw new ApiClientError(response.status, 'INVALID_JSON', 'Server returned invalid JSON');
  }

  if (response.status === 501) {
    const errorMsg =
      (json as { error?: { message?: string } })?.error?.message ||
      'This endpoint has not been implemented yet.';
    throw new ApiNotImplementedError(errorMsg);
  }

  if (!response.ok) {
    const errorObj = (json as { error?: { code?: string; message?: string } })?.error;
    throw new ApiClientError(
      response.status,
      errorObj?.code || 'HTTP_ERROR',
      errorObj?.message || `Request failed with status ${response.status}`,
    );
  }

  return json as T;
}

export const api = {
  async getStatus(): Promise<StatusResponse> {
    if (isMockMode) {
      return StatusResponseSchema.parse(statusFixture);
    }
    const data = await request<unknown>('/api/status');
    return StatusResponseSchema.parse(data);
  },

  async getRepositories(): Promise<RepositoriesResponse> {
    if (isMockMode) {
      return RepositoriesResponseSchema.parse(repositoriesFixture);
    }
    const data = await request<unknown>('/api/repositories');
    return RepositoriesResponseSchema.parse(data);
  },

  async getOverview(repoId?: number): Promise<OverviewResponse> {
    if (isMockMode) {
      return OverviewResponseSchema.parse(overviewFixture);
    }
    const searchParams = new URLSearchParams();
    if (repoId !== undefined) searchParams.set('repoId', String(repoId));
    const query = searchParams.toString();
    const data = await request<unknown>(`/api/overview${query ? `?${query}` : ''}`);
    return OverviewResponseSchema.parse(data);
  },

  async getDecisions(
    query?: Omit<DecisionsQuery, 'page' | 'pageSize'> & {
      page?: number;
      pageSize?: number;
    },
  ): Promise<DecisionsResponse> {
    if (isMockMode) {
      return DecisionsResponseSchema.parse(decisionsListFixture);
    }
    const searchParams = new URLSearchParams();
    if (query?.repoId !== undefined) searchParams.set('repoId', String(query.repoId));
    if (query?.status) searchParams.set('status', query.status);
    if (query?.lifecycle) searchParams.set('lifecycle', query.lifecycle);
    if (query?.q) searchParams.set('q', query.q);
    if (query?.page) searchParams.set('page', String(query.page));
    if (query?.pageSize) searchParams.set('pageSize', String(query.pageSize));

    const qs = searchParams.toString();
    const data = await request<unknown>(`/api/decisions${qs ? `?${qs}` : ''}`);
    return DecisionsResponseSchema.parse(data);
  },

  async getDecision(id: number): Promise<DecisionDetail> {
    if (isMockMode) {
      return DecisionDetailSchema.parse(decisionDetailFixture);
    }
    const data = await request<unknown>(`/api/decisions/${id}`);
    return DecisionDetailSchema.parse(data);
  },

  async createImport(data: ImportRequest): Promise<JobAcceptedResponse> {
    const res = await request<unknown>('/api/imports', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return JobAcceptedResponseSchema.parse(res);
  },

  async getJob(id: number): Promise<Job> {
    const data = await request<unknown>(`/api/jobs/${id}`);
    return JobSchema.parse(data);
  },

  async checkPriorArt(data: PriorArtRequest): Promise<JobAcceptedResponse> {
    const res = await request<unknown>('/api/sandbox/prior-art', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return JobAcceptedResponseSchema.parse(res);
  },

  async getPriorArtReport(id: number): Promise<PriorArtReport> {
    if (isMockMode) {
      return PriorArtReportSchema.parse(priorArtReportFixture);
    }
    const data = await request<unknown>(`/api/sandbox/reports/${id}`);
    return PriorArtReportSchema.parse(data);
  },

  async extract(data: ExtractRequest): Promise<JobAcceptedResponse> {
    const res = await request<unknown>('/api/extract', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return JobAcceptedResponseSchema.parse(res);
  },

  async ask(data: AskRequest): Promise<AskResponse> {
    const res = await request<unknown>('/api/ask', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return AskResponseSchema.parse(res);
  },

  async getCodeTree(repoId: number): Promise<CodeTreeResponse> {
    const data = await request<unknown>(`/api/code/tree?repoId=${repoId}`);
    return CodeTreeResponseSchema.parse(data);
  },

  async getCodeWhy(repoId: number, path: string): Promise<CodeWhyResponse> {
    const params = new URLSearchParams({ repoId: String(repoId), path });
    const data = await request<unknown>(`/api/code/why?${params.toString()}`);
    return CodeWhyResponseSchema.parse(data);
  },

  async getRadar(repoId?: number, state?: string): Promise<RadarResponse> {
    const params = new URLSearchParams();
    if (repoId) params.set('repoId', String(repoId));
    if (state) params.set('state', state);
    const qs = params.toString();
    const data = await request<unknown>(`/api/radar${qs ? `?${qs}` : ''}`);
    return RadarResponseSchema.parse(data);
  },

  async recheckRadar(data: RadarRecheckRequest): Promise<RadarResponse> {
    const res = await request<unknown>('/api/radar/recheck', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return RadarResponseSchema.parse(res);
  },

  async getTimeline(decisionId: number): Promise<TimelineResponse> {
    const data = await request<unknown>(`/api/timeline/${decisionId}`);
    return TimelineResponseSchema.parse(data);
  },

  async getRelationships(decisionId: number): Promise<RelationshipsResponse> {
    const data = await request<unknown>(`/api/relationships?decisionId=${decisionId}`);
    return RelationshipsResponseSchema.parse(data);
  },

  async getSource(id: number): Promise<SourceDetailResponse> {
    const data = await request<unknown>(`/api/sources/${id}`);
    return SourceDetailResponseSchema.parse(data);
  },

  async getBenchmarkCases(): Promise<BenchmarkCasesResponse> {
    const data = await request<unknown>('/api/benchmark/cases');
    return BenchmarkCasesResponseSchema.parse(data);
  },

  async runBenchmark(data: BenchmarkRunRequest): Promise<BenchmarkRunAcceptedResponse> {
    const res = await request<unknown>('/api/benchmark/run', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return BenchmarkRunAcceptedResponseSchema.parse(res);
  },

  async getBenchmarkRun(id: number): Promise<BenchmarkRun> {
    const data = await request<unknown>(`/api/benchmark/runs/${id}`);
    return BenchmarkRunSchema.parse(data);
  },

  async confirmBenchmark(
    id: number,
    data: BenchmarkConfirmRequest,
  ): Promise<BenchmarkConfirmResponse> {
    const res = await request<unknown>(`/api/benchmark/runs/${id}/confirm`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return BenchmarkConfirmResponseSchema.parse(res);
  },

  async getDemoStatus(): Promise<DemoStatusResponse> {
    const data = await request<unknown>('/api/demo/status');
    return DemoStatusResponseSchema.parse(data);
  },

  async seedDemo(): Promise<DemoSeedResponse> {
    const res = await request<unknown>('/api/demo/seed', { method: 'POST' });
    return DemoSeedResponseSchema.parse(res);
  },

  async resetDemo(): Promise<DemoResetResponse> {
    const res = await request<unknown>('/api/demo/reset', { method: 'POST' });
    return DemoResetResponseSchema.parse(res);
  },

  getDecisionDetail(id: number): Promise<DecisionDetail> {
    return this.getDecision(id);
  },

  // Fixture providers for review and fallback preview
  fixtures: {
    status: () => StatusResponseSchema.parse(statusFixture),
    repositories: () => RepositoriesResponseSchema.parse(repositoriesFixture),
    overview: () => OverviewResponseSchema.parse(overviewFixture),
    decisions: () => DecisionsResponseSchema.parse(decisionsListFixture),
    decisionDetail: () => DecisionDetailSchema.parse(decisionDetailFixture),
    priorArtReport: () => PriorArtReportSchema.parse(priorArtReportFixture),
  },
};
