export interface MockUser {
  id: string;
  name: string;
  email: string;
  balance: number;
  status: 'Active' | 'Suspended' | 'Flagged';
  role: string;
}

export interface MockTransaction {
  id: string;
  userId: string;
  userName: string;
  type: 'Deposit' | 'Withdrawal' | 'Transfer';
  amount: number;
  status: 'Complete' | 'Failed' | 'Blocked' | 'Pending';
  timestamp: Date;
}
