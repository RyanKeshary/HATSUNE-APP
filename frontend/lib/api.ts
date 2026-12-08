import type {
  AnalyticsSummaryResponse,
  CalibrationStatusResponse,
  FeaturesResponse,
  HealthResponse,
  HistoryResponse,
  ModelStatusResponse,
  PredictionResponse,
  PreprocessResponse,
  SimulationResponse,
  TrainingSessionRecord,
  TrainResponse,
  VocabularyItem,
} from "@/types/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "https://hatsune-backend-8owt.onrender.com";

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`;
    try {
      const payload = await response.json();
      if (typeof payload?.detail === "string") {
        detail = payload.detail;
      }
    } catch {
      // Ignore JSON parse errors on error responses
    }
    throw new ApiError(response.status, detail);
  }

  return response.json() as Promise<T>;
}

export const hatsuneApi = {
  getBaseUrl: () => API_BASE_URL,
  getHealth: () => apiFetch<HealthResponse>("/api/health"),

  generateSimulation: (body: {
    word?: string;
    duration_sec?: number;
    sample_rate?: number;
    amplitude?: number;
    noise_level?: number;
    seed?: number | null;
    include_mains_hum?: boolean;
  }) =>
    apiFetch<SimulationResponse>("/api/simulation/generate", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  preprocessSignal: (body: {
    samples: number[][];
    sample_rate?: number;
    baseline_correction?: boolean;
    bandpass?: boolean;
    lowcut_hz?: number;
    highcut_hz?: number;
    notch_50hz?: boolean;
    normalize?: boolean;
    smooth_window?: number;
  }) =>
    apiFetch<PreprocessResponse>("/api/signal/preprocess", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  extractFeatures: (body: { samples: number[][]; channel_names?: string[] }) =>
    apiFetch<FeaturesResponse>("/api/signal/features", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  trainModel: (body: {
    algorithms?: string[];
    samples_per_class?: number;
    test_size?: number;
    noise_level?: number;
    seed?: number;
    include_calibration?: boolean;
    preferred_algorithm?: string;
  }) =>
    apiFetch<TrainResponse>("/api/model/train", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getModelStatus: () => apiFetch<ModelStatusResponse>("/api/model/status"),
  getModelMetrics: () =>
    apiFetch<{ sessions: TrainingSessionRecord[] }>("/api/model/metrics"),
  activateModel: (model_id: number) =>
    apiFetch<{ status: string; model_id: number; name: string }>(
      "/api/model/activate",
      {
        method: "POST",
        body: JSON.stringify({ model_id }),
      }
    ),

  predict: (body: {
    samples: number[][];
    sample_rate?: number;
    source_type?: string;
    is_simulated?: boolean;
    communication_session_id?: number | null;
  }) =>
    apiFetch<PredictionResponse>("/api/predict", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  createCommSession: (body: {
    source_type?: string;
    language?: string;
    constructed_sentence?: string;
  }) =>
    apiFetch<{ session_id: number }>("/api/communication/session", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  sendPredictionFeedback: (body: {
    prediction_id: number;
    status: "confirmed" | "rejected";
    communication_session_id?: number | null;
  }) =>
    apiFetch<{ prediction_id: number; word: string; status: string }>(
      "/api/communication/feedback",
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    ),

  buildPhrase: (body: { words: string[]; language: "en" | "hi" | "mr" }) =>
    apiFetch<{
      raw_words: string[];
      suggested_phrase: string;
      language: string;
      is_template_match: boolean;
    }>("/api/communication/phrase", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  endCommSession: (sessionId: number, sentence: string) =>
    apiFetch<{ session_id: number }>(
      `/api/communication/session/${sessionId}/end?sentence=${encodeURIComponent(sentence)}`,
      { method: "POST" }
    ),

  addCalibrationSample: (body: {
    word: string;
    amplitude?: number;
    noise_level?: number;
    seed?: number | null;
    source_type?: string;
    is_simulated?: boolean;
  }) =>
    apiFetch<{
      sample_id: number;
      word: string;
      quality: { quality_score: number; label: string };
      is_simulated: boolean;
    }>("/api/calibration/add", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getCalibrationStatus: () =>
    apiFetch<CalibrationStatusResponse>("/api/calibration/status"),

  deleteCalibrationSample: (sampleId: number) =>
    apiFetch<{ status: string }>(`/api/calibration/sample/${sampleId}`, {
      method: "DELETE",
    }),

  getVocabulary: () =>
    apiFetch<{ items: VocabularyItem[] }>("/api/vocabulary"),

  createVocabulary: (body: {
    word: string;
    category: string;
    preferred_phrase?: string;
    hindi_text?: string;
    marathi_text?: string;
  }) =>
    apiFetch<VocabularyItem>("/api/vocabulary", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateVocabulary: (
    id: number,
    body: {
      word?: string;
      category?: string;
      preferred_phrase?: string;
      hindi_text?: string;
      marathi_text?: string;
    }
  ) =>
    apiFetch<VocabularyItem>(`/api/vocabulary/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  deleteVocabulary: (id: number) =>
    apiFetch<{ status: string }>(`/api/vocabulary/${id}`, {
      method: "DELETE",
    }),

  getHistory: (limit = 50) =>
    apiFetch<HistoryResponse>(`/api/history?limit=${limit}`),

  getAnalyticsSummary: () =>
    apiFetch<AnalyticsSummaryResponse>("/api/analytics/summary"),

  getSettings: () =>
    apiFetch<{ settings: Record<string, unknown> }>("/api/settings"),

  updateSettings: (settings: Record<string, unknown>) =>
    apiFetch<{ settings: Record<string, unknown> }>("/api/settings", {
      method: "PUT",
      body: JSON.stringify({ settings }),
    }),

  resetUserData: () =>
    apiFetch<{ status: string }>("/api/data/reset", { method: "DELETE" }),
};
