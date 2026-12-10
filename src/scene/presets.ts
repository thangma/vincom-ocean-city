export type CameraPresetId =
  | 'overview'
  | 'front'
  | 'bridge'
  | 'east'
  | 'topdown'
  | 'vinpalace'
  | 'metro-entrance'
  | 'metro-concourse'
  | 'metro-platform';

export type LightingMode = 'day' | 'golden' | 'night';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Toàn cảnh',
    position: [-58, 34, 86],
    target: [-2, 4, 8],
  },
  {
    id: 'front',
    label: 'Mặt tiền',
    position: [0, 14, 72],
    target: [0, 6, 16],
  },
  {
    id: 'bridge',
    label: 'Cầu Sóng Đỏ',
    position: [-72, 22, 54],
    target: [-32, 4, 22],
  },
  {
    id: 'east',
    label: 'Cánh Đông',
    position: [74, 26, 62],
    target: [28, 5, 6],
  },
  {
    id: 'topdown',
    label: 'Từ trên cao',
    position: [0, 148, -6],
    target: [0, 0, -4],
  },
  {
    id: 'vinpalace',
    label: 'VinPalace & Vườn Âu',
    position: [-14, 22, -78],
    target: [0, 4, -22],
  },
  {
    id: 'metro-entrance',
    label: 'Cửa ga Metro',
    position: [0.8, 2.8, 34.4],
    target: [-8.6, 2.2, 33.9],
  },
  {
    id: 'metro-concourse',
    label: 'Sảnh vé ngầm',
    position: [-18.5, -3.1, 31.4],
    target: [1.5, -4.5, 23.2],
  },
  {
    id: 'metro-platform',
    label: 'Ke ga Metro',
    position: [-23.5, -8.6, 14.6],
    target: [3.0, -10.2, 10.2],
  },
];

export interface LandmarkInfo {
  id: string;
  title: string;
  subtitle: string;
  presetId: CameraPresetId;
}

export const LANDMARK_PRESETS: Record<string, CameraPresetId> = {
  'vincom-bow': 'front',
  'red-bridge': 'bridge',
  'east-anchor': 'east',
  vinpalace: 'vinpalace',
  'rear-garden': 'vinpalace',
  'ocean-city-villas': 'overview',
  'metro-entrance': 'metro-entrance',
  'metro-station': 'metro-platform',
};
