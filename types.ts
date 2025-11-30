export enum AppState {
  EXTERIOR = 'EXTERIOR',
  ENTERING = 'ENTERING',
  INTERIOR = 'INTERIOR',
  REVIEW = 'REVIEW'
}

export enum PhotoStyle {
  NOIR = 'NOIR', // High contrast vintage
  VIVID = 'VIVID' // Colorful happy
}

export interface PhotoSession {
  images: string[]; // Base64 strings
  style: PhotoStyle;
  date: string;
}

export const FILTERS = {
  [PhotoStyle.NOIR]: {
    name: 'Noir Classic',
    css: 'contrast(1.4) brightness(0.9) grayscale(1) sepia(0.3)',
    description: 'High contrast B&W'
  },
  [PhotoStyle.VIVID]: {
    name: 'Technicolor Pop',
    css: 'saturate(1.8) contrast(1.1) brightness(1.05) hue-rotate(-5deg)',
    description: 'Vibrant & Happy'
  }
};