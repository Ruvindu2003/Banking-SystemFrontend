import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

export interface UserSession {
  email: string;
  role: string;
  name: string;
  token?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/auth';

  currentUser = signal<UserSession | null>(null);

  constructor() {
    if (typeof window !== 'undefined') {
      const email = localStorage.getItem('ws_user_email');
      const role = localStorage.getItem('ws_user_role');
      const name = localStorage.getItem('ws_user_name');
      const token = localStorage.getItem('ws_user_token');

      if (email && role && name) {
        this.currentUser.set({ email, role, name, token: token || undefined });
      }
    }
  }

  login(email: string, password: string): Observable<UserSession> {
    return this.http.post<UserSession>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap(session => {
        this.currentUser.set(session);
        if (typeof window !== 'undefined') {
          localStorage.setItem('ws_user_email', session.email);
          localStorage.setItem('ws_user_role', session.role);
          localStorage.setItem('ws_user_name', session.name);
          if (session.token) {
            localStorage.setItem('ws_user_token', session.token);
          }
        }
      })
    );
  }

  signup(fullName: string, email: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/signup`, { fullName, email, password });
  }

  logout(): void {
    this.currentUser.set(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ws_user_email');
      localStorage.removeItem('ws_user_role');
      localStorage.removeItem('ws_user_name');
      localStorage.removeItem('ws_user_token');
      localStorage.removeItem('ws_client_balance');
    }
  }

  isLoggedIn(): boolean {
    return this.currentUser() !== null;
  }
}
