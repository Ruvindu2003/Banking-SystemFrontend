export interface ManagedClient {
  id: string;
  name: string;
  email: string;
  balance: number;
  status: 'Active' | 'Suspended' | 'Flagged';
  riskProfile: 'Conservative' | 'Balanced' | 'Aggressive';
}

export interface PendingApproval {
  id: string;
  clientName: string;
  clientId: string;
  type: string;
  amount: number;
  flagReason: string;
  timestamp: Date;
}
