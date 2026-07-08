import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CustomerService } from '../services/customer.service';
import { SavingsGoal, ClientTransaction } from '../models/customer.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly customerService = inject(CustomerService);

  // Profile Information Signals
  userName = signal('Loading...');
  userRole = signal('Client');
  userEmail = signal('');
  accountNumber = signal('');
  
  // Financial Signals
  balance = signal(0);
  creditLimit = signal(0);
  creditUsed = signal(0);
  monthlyInvestments = signal(0);

  // Goals
  goals = signal<SavingsGoal[]>([]);

  // Transactions
  transactions = signal<ClientTransaction[]>([]);

  // Toast System
  toasts = signal<{ id: number; message: string; type: 'success' | 'info' | 'error' | 'warning' }[]>([]);
  private toastIdCounter = 0;

  // Forms
  transferForm: FormGroup = this.fb.group({
    payeeName: ['', [Validators.required, Validators.minLength(3)]],
    accountNum: ['', [Validators.required, Validators.pattern(/^[A-Z0-9-]{6,15}$/)]],
    amount: ['', [Validators.required, Validators.min(10)]]
  });

  goalForm: FormGroup = this.fb.group({
    goalName: ['', Validators.required],
    amount: ['', [Validators.required, Validators.min(1)]]
  });

  // Modals
  isTransferModalOpen = signal(false);
  isGoalModalOpen = signal(false);

  ngOnInit(): void {
    this.refreshData();
  }

  refreshData(): void {
    this.customerService.getProfile().subscribe({
      next: (profile) => {
        this.userName.set(profile.name);
        this.userRole.set(profile.role);
        this.userEmail.set(profile.email);
        this.accountNumber.set(profile.accountNumber);
        this.balance.set(profile.balance);
        this.creditLimit.set(profile.creditLimit);
        this.creditUsed.set(profile.creditUsed);
        this.monthlyInvestments.set(profile.monthlyInvestments);
      },
      error: () => this.addToast('Failed to load profile details', 'error')
    });

    this.customerService.getGoals().subscribe({
      next: (goals) => this.goals.set(goals),
      error: () => this.addToast('Failed to load savings goals', 'error')
    });

    this.customerService.getTransactions().subscribe({
      next: (txs) => this.transactions.set(txs),
      error: () => this.addToast('Failed to load transactions', 'error')
    });
  }

  // Actions
  onLogout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ws_user_email');
      localStorage.removeItem('ws_user_role');
      localStorage.removeItem('ws_user_name');
    }
    this.router.navigate(['/login']);
  }

  openTransferModal(): void {
    this.transferForm.reset();
    this.isTransferModalOpen.set(true);
  }

  closeTransferModal(): void {
    this.isTransferModalOpen.set(false);
  }

  onTransferSubmit(): void {
    if (this.transferForm.invalid) {
      this.transferForm.markAllAsTouched();
      return;
    }

    const { payeeName, accountNum, amount } = this.transferForm.value;
    const numericAmount = Number(amount);

    this.customerService.transfer(payeeName, accountNum, numericAmount).subscribe({
      next: (res) => {
        this.addToast(res.message || 'Transfer completed successfully', 'success');
        this.closeTransferModal();
        this.refreshData();
      },
      error: (err) => {
        this.addToast(err.error?.message || 'Transfer failed. Check balance and inputs.', 'error');
      }
    });
  }

  openGoalModal(): void {
    this.goalForm.reset({
      goalName: this.goals().length ? this.goals()[0].name : ''
    });
    this.isGoalModalOpen.set(true);
  }

  closeGoalModal(): void {
    this.isGoalModalOpen.set(false);
  }

  onGoalSubmit(): void {
    if (this.goalForm.invalid) {
      this.goalForm.markAllAsTouched();
      return;
    }

    const { goalName, amount } = this.goalForm.value;
    const numericAmount = Number(amount);

    this.customerService.creditGoal(goalName, numericAmount).subscribe({
      next: (res) => {
        this.addToast(res.message || 'Successfully credited savings goal', 'success');
        this.closeGoalModal();
        this.refreshData();
      },
      error: (err) => {
        this.addToast(err.error?.message || 'Goal funding failed', 'error');
      }
    });
  }

  // Toasts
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
