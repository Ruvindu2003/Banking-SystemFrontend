import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ThemeService } from '../services/theme.service';
import { LiveStatusBarComponent } from '../shared/live-status-bar/live-status-bar.component';
import { ManagerService } from '../services/manager.service';
import { ManagedClient, PendingApproval } from '../models/manager.model';

@Component({
  selector: 'app-manager',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, LiveStatusBarComponent],
  templateUrl: './manager.component.html',
  styleUrls: ['./manager.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ManagerComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly managerService = inject(ManagerService);
  protected readonly theme = inject(ThemeService);

  // Manager Metadata
  managerName = signal('Sarah Jenkins');
  managerRole = signal('Senior Wealth Executive');
  managerEmail = signal('manager@wealthsync.com');

  // Managed Clients
  clients = signal<ManagedClient[]>([]);

  // Transaction Approvals Queue
  approvals = signal<PendingApproval[]>([]);

  // Communications Form
  messageForm: FormGroup = this.fb.group({
    clientId: ['', Validators.required],
    message: ['', [Validators.required, Validators.minLength(5)]]
  });

  // Toasts
  toasts = signal<{ id: number; message: string; type: 'success' | 'info' | 'error' | 'warning' }[]>([]);
  private toastIdCounter = 0;

  // Computeds
  totalAUM = computed(() => {
    return this.clients().reduce((sum, c) => sum + c.balance, 0);
  });

  avgClientAUM = computed(() => {
    const list = this.clients();
    return list.length ? this.totalAUM() / list.length : 0;
  });

  flaggedApprovalsCount = computed(() => {
    return this.approvals().length;
  });

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      const name = localStorage.getItem('ws_user_name');
      const email = localStorage.getItem('ws_user_email');
      const role = localStorage.getItem('ws_user_role');

      if (name) this.managerName.set(name);
      if (email) this.managerEmail.set(email);
      if (role) this.managerRole.set(role);
    }
    this.refreshData();
  }

  refreshData(): void {
    this.managerService.getClients().subscribe({
      next: (clients) => this.clients.set(clients),
      error: () => this.addToast('Failed to load managed clients list', 'error')
    });

    this.managerService.getApprovals().subscribe({
      next: (approvals) => this.approvals.set(approvals),
      error: () => this.addToast('Failed to load transaction approvals queue', 'error')
    });
  }

  // Approvals actions
  approveTransaction(approvalId: string): void {
    this.managerService.approveTransaction(approvalId).subscribe({
      next: (res) => {
        this.addToast(res.message || `Transaction approved successfully`, 'success');
        this.refreshData();
      },
      error: (err) => this.addToast(err.error?.message || 'Failed to approve transaction', 'error')
    });
  }

  rejectTransaction(approvalId: string): void {
    this.managerService.rejectTransaction(approvalId).subscribe({
      next: (res) => {
        this.addToast(res.message || `Transaction rejected successfully`, 'success');
        this.refreshData();
      },
      error: (err) => this.addToast(err.error?.message || 'Failed to reject transaction', 'error')
    });
  }

  // Message dispatcher
  onSendMessage(): void {
    if (this.messageForm.invalid) {
      this.messageForm.markAllAsTouched();
      return;
    }

    const { clientId, message } = this.messageForm.value;
    
    this.managerService.sendMessage(clientId, message).subscribe({
      next: (res) => {
        this.addToast(res.message || 'Advisory message dispatched successfully', 'success');
        this.messageForm.get('message')?.reset();
      },
      error: (err) => this.addToast(err.error?.message || 'Failed to send message', 'error')
    });
  }

  onLogout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ws_user_email');
      localStorage.removeItem('ws_user_role');
      localStorage.removeItem('ws_user_name');
    }
    this.router.navigate(['/login']);
  }

  // Toasts Manager
  addToast(message: string, type: 'success' | 'info' | 'error' | 'warning' = 'info'): void {
    const id = this.toastIdCounter++;
    this.toasts.update(current => [...current, { id, message, type }]);
    
    setTimeout(() => {
      this.removeToast(id);
    }, 4000);
  }

  removeToast(id: number): void {
    this.toasts.update(current => current.filter(t => t.id !== id));
  }
}
