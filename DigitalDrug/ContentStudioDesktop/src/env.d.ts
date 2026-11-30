import type { Cue, Recording, Settings } from './core/model';
import type { LiveCommand, LiveSession, LiveState } from './live/model';
export type VisualPreset = { id: string; title: string; collection?: string; authorPreset: string; preset?: unknown };
export type ExportRequest = { recording: Recording; settings: Settings; duration: number; width: number; height: number; audio: ArrayBuffer; srt: string };
export interface DesktopBridge {
  update(action: 'status' | 'check' | 'download' | 'install'): Promise<{ current: string; phase: string; message: string; version: string | null; notes: string; url: string }>;
  viewReleases(): Promise<void>;
  storyEngine(input: Record<string, unknown>): Promise<any>;
  exportStory(id: string): Promise<string | null>;
  importStory(metadata?: Record<string, unknown>): Promise<Recording | null>;
  beginExport(request: ExportRequest): Promise<{ cancelled: boolean; id?: string }>;
  writeFrame(id: string, jpeg: ArrayBuffer, index: number): Promise<void>;
  finishExport(id: string): Promise<{ path: string }>;
  cancelExport(id: string): Promise<void>;
  showExport(): Promise<void>;
  livePrepare(session: LiveSession): Promise<void>;
  liveOpen(): Promise<void>;
  liveCommand(command: LiveCommand): Promise<void>;
  onLiveState(callback: (state: LiveState) => void): () => void;
  onLiveFrame(callback: (frame: string) => void): () => void;
  saveLive(session: LiveSession): Promise<boolean>;
  loadLive(): Promise<unknown | null>;
}
declare global {
  interface Window {
    ZenWavePresets: VisualPreset[];
    butterchurn: { default: { createVisualizer(context: null, canvas: HTMLCanvasElement, options: Record<string, number>): {
      loadPreset(preset: unknown, blend: number): void;
      render(options: { elapsedTime: number; audioLevels: { timeByteArray: Uint8Array; timeByteArrayL: Uint8Array; timeByteArrayR: Uint8Array } }): void;
    } } };
    studio?: DesktopBridge;
    liveOutput?: {
      ready(): void;
      onPrepare(callback: (session: LiveSession) => void): () => void;
      onCommand(callback: (command: LiveCommand) => void): () => void;
      publish(state: LiveState): void;
      preview(frame: string): void;
    };
  }
}
