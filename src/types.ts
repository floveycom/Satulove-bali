export type AppState = 'idle' | 'ready' | 'drawing' | 'countdown' | 'winner';

export interface Participant {
  id: string;
  name: string;
  kodeUndian: string;
  foto?: string;
  alamat?: string;
  sosmed?: string;
  kontak?: string;
  [key: string]: any;
}
