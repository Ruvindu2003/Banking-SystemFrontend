import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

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

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/admin';

  getUsers(): Observable<MockUser[]> {
    return this.http.get<MockUser[]>(`${this.apiUrl}/users`);
  }

  createUser(user: Omit<MockUser, 'id'>): Observable<MockUser> {
    return this.http.post<MockUser>(`${this.apiUrl}/users`, user);
  }

  updateUserStatus(userId: string, status: 'Active' | 'Suspended' | 'Flagged'): Observable<any> {
    return this.http.put(`${this.apiUrl}/users/${userId}/status`, { status });
  }

  adjustBalance(userId: string, changeAmount: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/users/${userId}/balance`, { changeAmount });
  }

  deleteUser(userId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/users/${userId}`);
  }

  getSystemTransactions(): Observable<MockTransaction[]> {
    return this.http.get<MockTransaction[]>(`${this.apiUrl}/transactions`);
  }

  simulateTransaction(userId: string, type: 'Deposit' | 'Withdrawal' | 'Transfer', amount: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/simulate`, { userId, type, amount });
  }
}
