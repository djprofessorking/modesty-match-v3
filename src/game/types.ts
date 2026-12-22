export interface SpriteFrame {
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotated?: boolean;
  hx: number;
  hy: number;
  pts?: Record<string, { x: number; y: number }>;
}

export interface TileDef {
  x: number;
  y: number;
  w: number;
  h: number;
  frame: number;
  pairId: number;
}

export interface LevelDef {
  level: number;
  tiles: TileDef[];
}

export interface MapSpritePlacement {
  x: number;
  y: number;
  w: number;
  h: number;
  ang: number;
  frame: number;
}

export interface MapDecorPlacement extends MapSpritePlacement {
  kind: 'asset1' | 'asset2' | 'asset4';
}

export interface LevelButtonPlacement {
  level: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface EgyptMatchDataset {
  viewport: { width: number; height: number };
  mapHeight: number;
  sprites: Record<string, SpriteFrame[]>;
  levelMap: {
    roads: MapSpritePlacement[];
    decor: MapDecorPlacement[];
    levelButtons: LevelButtonPlacement[];
  };
  levels: LevelDef[];
}

export interface SaveState {
  unlockedLevel: number;
  starsByLevel: Record<number, number>;
  plus20Chances: number;
  musicEnabled: boolean;
  musicVolume: number;
  soundEnabled: boolean;
  paidUnlocked: boolean;
}

export type GameScreen = 'main' | 'map' | 'play';
