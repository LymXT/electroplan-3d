export type Point = { x: number; y: number }; // meters, 2D plan coords (y goes "down" on screen)

export type RoomType = 'living' | 'bedroom' | 'kitchen' | 'bathroom' | 'hall' | 'other';

export interface Room {
  id: string;
  name: string;
  type: RoomType;
  polygon: Point[];
}

export interface Wall {
  id: string;
  a: Point;
  b: Point;
  thickness: number; // thickness in meters, default 0.2
}

export type OpeningKind = 'door' | 'window';

export interface Opening {
  id: string;
  wallId: string;
  kind: OpeningKind;
  offset: number; // distance from wall.a along the wall to opening start, meters
  width: number;  // door 0.9, window 1.2
  height: number; // door 2.1, window 1.4
  sill: number;   // door 0, window 0.9
}

export type ElementKind = 'light' | 'switch' | 'socket' | 'power' | 'panel';
export type PowerPreset = 'stove' | 'washer' | 'boiler' | 'ac' | 'dishwasher';

export interface PlanElement {
  id: string;
  kind: ElementKind;
  pos: Point;
  mountHeight: number;  // meters above floor (light = ceiling height)
  powerW?: number;      // override of default power
  preset?: PowerPreset; // only for kind === 'power'
  label?: string;
}

export interface Underlay {
  dataUrl: string;
  scale: number; // meters per image pixel
  offset: Point;
  opacity: number;
}

export interface Plan {
  version: 1;
  name: string;
  ceilingHeight: number; // meters, default 2.7
  walls: Wall[];
  rooms: Room[];
  openings: Opening[];
  elements: PlanElement[]; // at most one element of kind 'panel'
  underlay?: Underlay;
}

export type Tool =
  | 'select'
  | 'room'
  | 'wall'
  | 'door'
  | 'window'
  | 'light'
  | 'switch'
  | 'socket'
  | 'power'
  | 'panel'
  | 'calibrate';

export type AppTab = '2d' | '3d' | 'estimate';

export interface LayerVisibility {
  walls: boolean;
  cables: boolean;
  lights: boolean;
  sockets: boolean;
  power: boolean;
  elements: boolean;
  ceiling: boolean;
}
