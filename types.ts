
export interface GeneratedResult {
  id: string;
  url: string;
  timestamp: number;
}

export type AppMode = 'solo' | 'group';

export interface AppState {
  mode: AppMode;
  sourceImage: string | null; // For solo mode
  sourceImages: (string | null)[]; // For group mode (up to 4 people)
  prompt: string;
  results: GeneratedResult[];
  selectedResult: GeneratedResult | null; // For preview modal
  isGenerating: boolean;
  progress: number;
  error: string | null;
}
