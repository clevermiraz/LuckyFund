export interface Participant {
  id: string;
  name: string;
  color: string;
}

export interface DrawRecord {
  id: string;
  winner: Participant;
  timestamp: Date;
  position: number;
}

export type GlobeState = "idle" | "drawing" | "selected" | "done";
