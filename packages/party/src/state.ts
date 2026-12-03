import type { Attendance, Vehicle } from '../../shared/src';
import type { DailyFortune, GiftKind, GiftDetails } from '../../shared/src/party';

export interface FamilyResponse {
  giftDetails?: GiftDetails;
  vehicle?: Vehicle | null;
  statuses: Record<string, Attendance>;
  gifts: GiftKind[];
  revision: number;
  fortune: DailyFortune | null;
  updatedAt: string;
}
export interface PartyState {
  version: 1;
  responses: Record<string, FamilyResponse>;
}
export interface PartyInput {
  path: string;
  method: string;
  session?: string;
  body?: unknown;
}
export class PartyError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const emptyState = (): PartyState => ({ version: 1, responses: {} });
