export interface SignalSourceAvailability {
  available: boolean;
  is_simulated: boolean;
  status_label: string;
  notes: string;
}

export interface HealthResponse {
  status: "healthy" | "degraded" | string;
  service: string;
  version: string;
  environment: string;
  database_connected: boolean;
  signal_sources: Record<string, SignalSourceAvailability>;
}

export interface ChannelFeatures {
  mav: number;
  rms: number;
  variance: number;
  waveform_length: number;
  zero_crossings: number;
}

export interface SignalQuality {
  quality_score: number;
  label: "Good" | "Fair" | "Poor" | string;
  snr_proxy?: number;
  warnings: string[];
}

export interface FeaturesResponse {
  per_channel: Record<string, ChannelFeatures>;
  summary: ChannelFeatures;
  feature_vector: number[];
  quality: SignalQuality;
}

export interface SimulationResponse {
  source_type: string;
  is_simulated: boolean;
  sample_rate: number;
  timestamp: string;
  session_id: string;
  channel_names: string[];
  samples: number[][];
  metadata: {
    target_word: string;
    amplitude: number;
    noise_level: number;
    seed: number | null;
  };
  features: FeaturesResponse;
}

export interface PreprocessResponse {
  processed_samples: number[][];
  applied_steps: string[];
  sample_rate: number;
  assumptions: string;
}

export interface ClassMetric {
  label: string;
  precision: number;
  recall: number;
  f1_score: number;
  support: number;
}

export interface EvaluationMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  labels: string[];
  confusion_matrix: number[][];
  per_class: ClassMetric[];
}

export interface TrainResponse {
  status: string;
  is_simulated_data: boolean;
  dataset: {
    is_simulated: boolean;
    total_samples: number;
    classes: string[];
    calibration_samples_included: number;
    train_samples: number;
    test_samples: number;
  };
  models: Array<{
    model_id: number;
    model_name: string;
    algorithm: string;
    is_simulated_data: boolean;
    metrics: EvaluationMetrics;
  }>;
  active_model_id: number | null;
  disclaimer: string;
}

export interface ModelVersionInfo {
  id: number;
  name: string;
  algorithm: string;
  is_active?: boolean;
  is_simulated_data: boolean;
  classes: string[];
  created_at: string;
}

export interface ModelStatusResponse {
  has_active_model: boolean;
  active_model: ModelVersionInfo | null;
  available_models: ModelVersionInfo[];
}

export interface TrainingSessionRecord {
  id: number;
  algorithm: string;
  dataset_source: string;
  is_simulated_data: boolean;
  sample_count: number;
  class_count: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  metrics: EvaluationMetrics & {
    train_samples?: number;
    test_samples?: number;
    calibration_samples_included?: number;
  };
  created_at: string;
}

export interface InferenceTrace {
  preprocessing_steps: string[];
  channel_contributions: Array<{
    channel: string;
    rms: number;
    mav: number;
    waveform_length: number;
    zero_crossings: number;
    activation_share: number;
  }>;
  class_probabilities: Array<{
    word: string;
    probability: number;
  }>;
  decision_margin: number;
  confidence_tier: "High" | "Moderate" | "Low" | string;
  decision_summary: string;
}

export interface PredictionResponse {
  prediction_id: number;
  predicted_word: string;
  confidence: number;
  alternatives: Array<{ word: string; confidence: number }>;
  model_name: string;
  algorithm: string;
  is_simulated: boolean;
  signal_quality: SignalQuality;
  features_summary: ChannelFeatures;
  inference_trace?: InferenceTrace;
}

export interface VocabularyItem {
  id: number;
  word: string;
  category: string;
  preferred_phrase: string | null;
  hindi_text: string | null;
  marathi_text: string | null;
  is_default: boolean;
  sample_count: number;
  calibrated: boolean;
  created_at: string;
}

export interface CalibrationWordStatus {
  vocabulary_id: number;
  word: string;
  category: string;
  total_samples: number;
  simulated_samples: number;
  real_samples: number;
  average_quality: number;
  calibrated: boolean;
  samples: Array<{
    id: number;
    source_type: string;
    is_simulated: boolean;
    quality_score: number;
    created_at: string;
  }>;
}

export interface CalibrationStatusResponse {
  last_calibration_date: string | null;
  recommended_min_samples_per_word: number;
  words: CalibrationWordStatus[];
}

export interface HistoryResponse {
  predictions: Array<{
    id: number;
    predicted_word: string;
    confidence: number;
    alternatives: Array<{ word: string; confidence: number }>;
    status: string;
    source_type: string;
    is_simulated: boolean;
    model_name: string | null;
    created_at: string;
  }>;
  sessions: Array<{
    id: number;
    source_type: string;
    is_simulated: boolean;
    constructed_sentence: string;
    language: string;
    created_at: string;
    ended_at: string | null;
  }>;
}

export interface AnalyticsSummaryResponse {
  total_sessions: number;
  total_predictions: number;
  confirmed_predictions: number;
  rejected_predictions: number;
  average_confidence: number;
  vocabulary_usage: Array<{ word: string; count: number }>;
  confidence_trend: Array<{
    index: number;
    word: string;
    confidence: number;
    status: string;
    created_at: string;
  }>;
  quality_trend: Array<{
    index: number;
    quality_score: number;
    is_simulated: boolean;
    created_at: string;
  }>;
  model_history: Array<{
    id: number;
    algorithm: string;
    accuracy: number;
    f1_score: number;
    is_simulated_data: boolean;
    created_at: string;
  }>;
  total_calibration_samples: number;
}
