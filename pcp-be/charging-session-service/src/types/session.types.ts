export enum SessionStatus {
  ACTIVE = "ACTIVE",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

export interface IStartSessionRequest {
  bookingId: string;
  stationId: string;
  userId: string;
}

export interface ISessionResponse {
  id: string;
  bookingId: string;
  stationId: string;
  userId: string;
  startTime: Date;
  endTime: Date | null;
  status: SessionStatus;
  durationMinutes: number | null;
  createdAt: Date;
  updatedAt: Date;
}
