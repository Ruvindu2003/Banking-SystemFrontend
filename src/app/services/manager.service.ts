import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ManagedClient, PendingApproval } from '../models/manager.model';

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
