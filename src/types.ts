export enum EventType {
  FEST = 'FEST',
  DRIVE = 'DRIVE',
}

export interface Event {
  id: string;
  name: string;
  type: EventType;
  date: string;
  stages: string[];
}

export interface Participant {
  id: string;
  studentId: string;
  name: string;
  email: string;
  eventId: string;
  transactionId: string;
  receiptUrl: string;
  isVerified: boolean;
  feedbackSubmitted: boolean;
  certificateHash?: string;
  createdAt: string;
}

export interface Attendance {
  id?: string;
  participantId: string;
  eventId: string;
  stages: Record<string, boolean>;
}

export interface FeedbackRecord {
  id?: string;
  participantId: string;
  eventId: string;
  rating: number;
  comments: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}
