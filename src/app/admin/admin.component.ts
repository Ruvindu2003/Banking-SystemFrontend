import { Component, ChangeDetectionStrategy, signal, computed, effect, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../services/theme.service';
import { LiveStatusBarComponent } from '../shared/live-status-bar/live-status-bar.component';
import { AdminService } from '../services/admin.service';
import { MockUser, MockTransaction } from '../models/admin.model';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, LiveStatusBarComponent],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminService = inject(AdminService);
  protected readonly theme = inject(ThemeService);

  currentTheme = this.theme.currentTheme;
  cardStyle = this.theme.cardStyle;
  
  // Widget visibility states
  showStats = signal(true);
  showChart = signal(true);
  showUsers = signal(true);
  showSimulator = signal(true);
  showLogs = signal(true);

  // System security settings toggles
  maintenanceMode = signal(false);
  mfaEnforced = signal(true);
  flagHighTransactions = signal(true);

  // User Management
  users = signal<MockUser[]>([]);
  searchQuery = signal('');
  statusFilter = signal<string>('all');

  // Transactions Log
  transactions = signal<MockTransaction[]>([]);

  // Simulation Form
  simForm: FormGroup = this.fb.group({
    userId: ['', Validators.required],
    type: ['Deposit', Validators.required],
    amount: ['', [Validators.required, Validators.min(1)]]
  });

  // User Add Form
  userForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    role: ['Standard Client', Validators.required],
    balance: [0, [Validators.required, Validators.min(0)]],
    status: ['Active', Validators.required]
  });

  // Toasts
  toasts = signal<{ id: number; message: string; type: 'success' | 'info' | 'error' | 'warning' }[]>([]);
  private toastIdCounter = 0;

  // Modals
  isAddUserModalOpen = signal(false);

  // Computeds
  filteredUsers = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const filter = this.statusFilter();
    
    return this.users().filter(u => {
      const matchesSearch = u.name.toLowerCase().includes(query) || 
                            u.email.toLowerCase().includes(query) || 
                            u.id.toLowerCase().includes(query);
      const matchesFilter = filter === 'all' || u.status === filter;
      return matchesSearch && matchesFilter;
    });
  });

  clientsList = computed(() => {
    return this.filteredUsers().filter(u => u.role.includes('Client'));
  });

  staffList = computed(() => {
    return this.filteredUsers().filter(u => u.role.includes('Manager') || u.role.includes('Admin'));
  });

  totalAssets = computed(() => {
    return this.users().reduce((sum, u) => sum + u.balance, 0);
  });

  avgBalance = computed(() => {
    const uList = this.users();
    return uList.length ? this.totalAssets() / uList.length : 0;
  });

  activeUsersCount = computed(() => {
    return this.users().filter(u => u.status === 'Active').length;
  });

  flaggedUsersCount = computed(() => {
    return this.users().filter(u => u.status !== 'Active').length;
  });

  constructor() {
    // Load config from LocalStorage if present
    if (typeof window !== 'undefined') {
      const savedStats = localStorage.getItem('ws_admin_show_stats');
      if (savedStats) this.showStats.set(savedStats === 'true');

      const savedChart = localStorage.getItem('ws_admin_show_chart');
      if (savedChart) this.showChart.set(savedChart === 'true');

      const savedUsers = localStorage.getItem('ws_admin_show_users');
      if (savedUsers) this.showUsers.set(savedUsers === 'true');

      const savedSim = localStorage.getItem('ws_admin_show_simulator');
      if (savedSim) this.showSimulator.set(savedSim === 'true');

      const savedLogs = localStorage.getItem('ws_admin_show_logs');
      if (savedLogs) this.showLogs.set(savedLogs === 'true');
    }

    // Effect to auto-save configs
    effect(() => {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ws_admin_show_stats', String(this.showStats()));
        localStorage.setItem('ws_admin_show_chart', String(this.showChart()));
        localStorage.setItem('ws_admin_show_users', String(this.showUsers()));
        localStorage.setItem('ws_admin_show_simulator', String(this.showSimulator()));
        localStorage.setItem('ws_admin_show_logs', String(this.showLogs()));
      }
    });
  }

  ngOnInit(): void {
    this.refreshData();
  }

  refreshData(): void {
    this.adminService.getUsers().subscribe({
      next: (users) => this.users.set(users),
      error: () => this.addToast('Failed to load user list', 'error')
    });

    this.adminService.getSystemTransactions().subscribe({
      next: (txs) => this.transactions.set(txs),
      error: () => this.addToast('Failed to load transaction logs', 'error')
    });
  }

  // Theme & card management
  setTheme(theme: 'emerald' | 'sapphire' | 'amethyst' | 'carbon'): void {
    this.theme.setTheme(theme);
    this.addToast(`Theme changed to ${theme.toUpperCase()}`, 'info');
  }

  setCardStyle(style: 'glass' | 'flat' | 'neon'): void {
    this.theme.setCardStyle(style);
    this.addToast(`Card style changed to ${style.toUpperCase()}`, 'info');
  }

  // Widget Toggles
  toggleWidget(widget: 'stats' | 'chart' | 'users' | 'simulator' | 'logs'): void {
    if (widget === 'stats') this.showStats.update(v => !v);
    if (widget === 'chart') this.showChart.update(v => !v);
    if (widget === 'users') this.showUsers.update(v => !v);
    if (widget === 'simulator') this.showSimulator.update(v => !v);
    if (widget === 'logs') this.showLogs.update(v => !v);
    this.addToast(`Toggled dashboard card`, 'info');
  }

  resetLayout(): void {
    this.theme.reset();
    this.showStats.set(true);
    this.showChart.set(true);
    this.showUsers.set(true);
    this.showSimulator.set(true);
    this.showLogs.set(true);
    this.addToast('Dashboard customisation reset to defaults', 'success');
  }

  // Actions
  changeUserStatus(userId: string, newStatus: 'Active' | 'Suspended' | 'Flagged'): void {
    this.adminService.updateUserStatus(userId, newStatus).subscribe({
      next: () => {
        this.addToast(`User ${userId} status set to ${newStatus}`, 'warning');
        this.refreshData();
      },
      error: (err) => this.addToast(err.error?.message || 'Failed to update user status', 'error')
    });
  }

  adjustBalance(userId: string, changeAmount: number): void {
    this.adminService.adjustBalance(userId, changeAmount).subscribe({
      next: () => {
        this.addToast(`Balance adjusted successfully by $${changeAmount.toLocaleString()}`, 'success');
        this.refreshData();
      },
      error: (err) => this.addToast(err.error?.message || 'Failed to adjust balance', 'error')
    });
  }

  deleteUser(userId: string): void {
    this.adminService.deleteUser(userId).subscribe({
      next: () => {
        this.addToast(`User account deleted successfully`, 'error');
        this.refreshData();
      },
      error: (err) => this.addToast(err.error?.message || 'Failed to delete user account', 'error')
    });
  }

  openAddUserModal(): void {
    this.userForm.reset({
      role: 'Standard Client',
      balance: 0,
      status: 'Active'
    });
    this.isAddUserModalOpen.set(true);
  }

  closeAddUserModal(): void {
    this.isAddUserModalOpen.set(false);
  }

  onAddUserSubmit(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    const { name, email, role, balance, status } = this.userForm.value;
    const newUser = {
      name,
      email,
      role,
      balance: Number(balance),
      status
    };

    this.adminService.createUser(newUser).subscribe({
      next: (user) => {
        this.addToast(`User ${user.name} registered successfully`, 'success');
        this.closeAddUserModal();
        this.refreshData();
      },
      error: (err) => this.addToast(err.error?.message || 'Failed to register user', 'error')
    });
  }

  // Simulate Transactions
  onSimulateSubmit(): void {
    if (this.simForm.invalid) {
      this.simForm.markAllAsTouched();
      return;
    }

    const { userId, type, amount } = this.simForm.value;
    const numericAmount = Number(amount);
    
    this.adminService.simulateTransaction(userId, type, numericAmount).subscribe({
      next: (res) => {
        this.addToast(res.message || 'Transaction simulation successful', 'success');
        this.simForm.get('amount')?.reset();
        this.refreshData();
      },
      error: (err) => this.addToast(err.error?.message || 'Transaction simulation failed', 'error')
    });
  }

  // Toasts Manager
  addToast(message: string, type: 'success' | 'info' | 'error' | 'warning' = 'info'): void {
    const id = this.toastIdCounter++;
    this.toasts.update(current => [...current, { id, message, type }]);
    
    // Auto-remove toast after 4 seconds
    setTimeout(() => {
      this.removeToast(id);
    }, 4000);
  }

  removeToast(id: number): void {
    this.toasts.update(current => current.filter(t => t.id !== id));
  }
}
