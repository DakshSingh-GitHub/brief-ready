import type {
  AnalyzeRequest,
  DeleteSessionResponse,
  EditableBrief,
  PatchBriefRequest,
  ReclassifyRequest,
  ReconcileRequest,
  SessionResponse,
} from "@/lib/types";

const API_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_BASE_URL) ||
  "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE.replace(/\/$/, "")}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      0,
      `Could not reach the BriefReady API at ${API_BASE}. Make sure the FastAPI backend is running.`
    );
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status}).`;
    try {
      const body = (await response.json()) as { detail?: string };
      if (typeof body?.detail === "string") detail = body.detail;
    } catch {
      // keep fallback detail
    }
    throw new ApiError(response.status, detail);
  }

  return (await response.json()) as T;
}

export async function checkHealth(): Promise<{
  status: string;
  model: string;
  storage_backend: string;
  version: string;
}> {
  return requestJson("/api/v1/health");
}

export async function analyzeInquiry(payload: AnalyzeRequest): Promise<SessionResponse> {
  return requestJson<SessionResponse>("/api/v1/analyze", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getSession(sessionId: string): Promise<SessionResponse> {
  return requestJson<SessionResponse>(`/api/v1/sessions/${encodeURIComponent(sessionId)}`);
}

export async function patchBrief(
  sessionId: string,
  payload: PatchBriefRequest
): Promise<EditableBrief> {
  return requestJson<EditableBrief>(
    `/api/v1/sessions/${encodeURIComponent(sessionId)}/brief`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function reconcileReply(
  sessionId: string,
  payload: ReconcileRequest
): Promise<SessionResponse> {
  return requestJson<SessionResponse>(
    `/api/v1/sessions/${encodeURIComponent(sessionId)}/reconcile`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function reclassifySession(
  sessionId: string,
  payload: ReclassifyRequest
): Promise<SessionResponse> {
  return requestJson<SessionResponse>(
    `/api/v1/sessions/${encodeURIComponent(sessionId)}/reclassify`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function deleteSession(sessionId: string): Promise<DeleteSessionResponse> {
  return requestJson<DeleteSessionResponse>(
    `/api/v1/sessions/${encodeURIComponent(sessionId)}`,
    {
      method: "DELETE",
    }
  );
}
