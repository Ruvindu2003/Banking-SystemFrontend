export interface SavingsGoal {
  name: string;
  current: number;
  target: number;
  color: string;
}

export interface ClientTransaction {
  id: string;
  name: string;
  category: string;
  amount: number;
  date: Date;
  status: 'Complete' | 'Pending' | 'Flagged';
}

export interface ChatMessage {
  sender: 'client' | 'advisor';
  text: string;
  time: Date;
}

export interface ClientProfile {
  name: string;
  email: string;
  role: string;
  accountNumber: string;
  balance: number;
  creditLimit: number;
  creditUsed: number;
  monthlyInvestments: number;
}
