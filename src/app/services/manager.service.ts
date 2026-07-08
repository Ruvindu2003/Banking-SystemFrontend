import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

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

@Injectable({
  providedIn: 'root'
})
export class ManagerService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/manager';

  getClients(): Observable<ManagedClient[]> {
    return this.http.get<ManagedClient[]>(`${this.apiUrl}/clients`);
  }

  getApprovals(): Observable<PendingApproval[]> {
    return this.http.get<PendingApproval[]>(`${this.apiUrl}/approvals`);
  }

  approveTransaction(approvalId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/approvals/${approvalId}/approve`, {});
  }

  rejectTransaction(approvalId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/approvals/${approvalId}/reject`, {});
  }

  sendMessage(clientId: string, message: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/messages`, { clientId, message });
  }
}
