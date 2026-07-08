import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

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

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/customer';

  getProfile(): Observable<ClientProfile> {
    return this.http.get<ClientProfile>(`${this.apiUrl}/profile`);
  }

  updateProfile(name: string, email: string): Observable<ClientProfile> {
    return this.http.put<ClientProfile>(`${this.apiUrl}/profile`, { name, email });
  }

  getGoals(): Observable<SavingsGoal[]> {
    return this.http.get<SavingsGoal[]>(`${this.apiUrl}/goals`);
  }

  createGoal(newGoalName: string, targetAmount: number, goalColor: string): Observable<SavingsGoal> {
    return this.http.post<SavingsGoal>(`${this.apiUrl}/goals`, { name: newGoalName, target: targetAmount, color: goalColor });
  }

  creditGoal(goalName: string, amount: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/goals/credit`, { goalName, amount });
  }

  getTransactions(): Observable<ClientTransaction[]> {
    return this.http.get<ClientTransaction[]>(`${this.apiUrl}/transactions`);
  }

  transfer(payeeName: string, accountNum: string, amount: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/transfers`, { payeeName, accountNum, amount });
  }

  applyLoan(loanAmount: number, loanTerm: number, interestRate: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/loans`, { loanAmount, loanTerm, interestRate });
  }

  getChatMessages(): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`${this.apiUrl}/chat`);
  }

  sendChatMessage(text: string): Observable<ChatMessage> {
    return this.http.post<ChatMessage>(`${this.apiUrl}/chat`, { text });
  }
}
