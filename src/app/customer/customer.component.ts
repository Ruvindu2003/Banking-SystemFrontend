import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ThemeService } from '../services/theme.service';
import { LiveStatusService } from '../services/live-status.service';
import { LiveStatusBarComponent } from '../shared/live-status-bar/live-status-bar.component';
import { CustomerService } from '../services/customer.service';
import { SavingsGoal, ClientTransaction, ChatMessage } from '../models/customer.model';

@Component({
  selector: 'app-customer',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, LiveStatusBarComponent],
  templateUrl: './customer.component.html',
  styleUrls: ['./customer.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomerComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly customerService = inject(CustomerService);
  protected readonly theme = inject(ThemeService);
  protected readonly live = inject(LiveStatusService);
  protected readonly Date = Date;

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

  // Card Customization Signals
  isCardFlipped = signal(false);
  cardColorTheme = signal<'emerald' | 'sapphire' | 'amethyst' | 'carbon'>('emerald');
  cardType = signal<'credit' | 'debit'>('credit');

  // Goals
  goals = signal<SavingsGoal[]>([]);

  // Transactions
  transactions = signal<ClientTransaction[]>([]);

  // Advanced Filtering Signals
  searchQuery = signal('');
  selectedCategory = signal('all');
  sortBy = signal<'date' | 'amount-desc' | 'amount-asc'>('date');

  // computed filtered and sorted transactions
  filteredTransactions = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const category = this.selectedCategory();
    const sort = this.sortBy();

    let list = this.transactions().filter(tx => {
      const matchesSearch = tx.name.toLowerCase().includes(query) || tx.id.toLowerCase().includes(query);
      const matchesCategory = category === 'all' || tx.category.toLowerCase() === category.toLowerCase();
      return matchesSearch && matchesCategory;
    });

    if (sort === 'date') {
      list = [...list].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } else if (sort === 'amount-desc') {
      list = [...list].sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    } else if (sort === 'amount-asc') {
      list = [...list].sort((a, b) => Math.abs(a.amount) - Math.abs(b.amount));
    }

    return list;
  });

  // Settings Toggles
  mfaEnabled = signal(true);
  pushAlerts = signal(true);
  emailAlerts = signal(false);

  // Advisor Live Chat Signal
  chatMessages = signal<ChatMessage[]>([]);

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

  createGoalForm: FormGroup = this.fb.group({
    newGoalName: ['', [Validators.required, Validators.minLength(3)]],
    targetAmount: ['', [Validators.required, Validators.min(100)]],
    goalColor: ['bg-primary', Validators.required]
  });

  loanForm: FormGroup = this.fb.group({
    loanAmount: [25000, [Validators.required, Validators.min(1000), Validators.max(500000)]],
    loanTerm: [24, [Validators.required, Validators.min(6), Validators.max(72)]],
    interestRate: [5.5, [Validators.required]]
  });

  profileForm: FormGroup = this.fb.group({
    editName: ['', [Validators.required, Validators.minLength(2)]],
    editEmail: ['', [Validators.required, Validators.email]]
  });

  chatForm: FormGroup = this.fb.group({
    messageText: ['', [Validators.required, Validators.minLength(1)]]
  });

  // Modals / Sections toggles
  isTransferModalOpen = signal(false);
  isGoalModalOpen = signal(false);
  isCreateGoalModalOpen = signal(false);
  activeTab = signal<'portfolio' | 'simulator' | 'settings'>('portfolio');

  // Computeds for Loan Simulation
  monthlyPayment = computed(() => {
    const P = this.loanForm.get('loanAmount')?.value || 0;
    const annualR = this.loanForm.get('interestRate')?.value || 5.5;
    const r = annualR / 12 / 100;
    const n = this.loanForm.get('loanTerm')?.value || 12;

    if (r === 0) return P / n;
    return (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  });

  totalPayback = computed(() => {
    const n = this.loanForm.get('loanTerm')?.value || 12;
    return this.monthlyPayment() * n;
  });

  totalInterest = computed(() => {
    const P = this.loanForm.get('loanAmount')?.value || 0;
    return Math.max(0, this.totalPayback() - P);
  });

  ngOnInit(): void {
    this.refreshData();

    // Sync active theme configuration from admin settings if saved
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('ws_admin_theme');
      if (savedTheme && ['emerald', 'sapphire', 'amethyst', 'carbon'].includes(savedTheme)) {
        this.cardColorTheme.set(savedTheme as 'emerald' | 'sapphire' | 'amethyst' | 'carbon');
        this.theme.setTheme(savedTheme as 'emerald' | 'sapphire' | 'amethyst' | 'carbon');
      }
    }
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

        this.profileForm.get('editName')?.setValue(profile.name);
        this.profileForm.get('editEmail')?.setValue(profile.email);
      },
      error: () => this.addToast('Failed to load profile details', 'error')
    });

    this.customerService.getGoals().subscribe({
      next: (goals) => this.goals.set(goals),
      error: () => this.addToast('Failed to load savings goals', 'error')
    });

    this.customerService.getTransactions().subscribe({
      next: (txs) => this.transactions.set(txs),
      error: () => this.addToast('Failed to load transaction history', 'error')
    });

    this.customerService.getChatMessages().subscribe({
      next: (msgs) => this.chatMessages.set(msgs),
      error: () => this.addToast('Failed to load chat history', 'error')
    });
  }

  // Navigation / Actions
  onLogout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ws_user_email');
      localStorage.removeItem('ws_user_role');
      localStorage.removeItem('ws_user_name');
    }
    this.router.navigate(['/login']);
  }

  setTab(tab: 'portfolio' | 'simulator' | 'settings'): void {
    this.activeTab.set(tab);
  }

  toggleCardFlip(): void {
    this.isCardFlipped.update(v => !v);
  }

  setCardTheme(theme: 'emerald' | 'sapphire' | 'amethyst' | 'carbon'): void {
    this.cardColorTheme.set(theme);
    this.theme.setTheme(theme);
    this.addToast(`Card style preset updated to ${theme.toUpperCase()}`, 'info');
  }

  setPortalTheme(theme: 'emerald' | 'sapphire' | 'amethyst' | 'carbon'): void {
    this.theme.setTheme(theme);
    this.cardColorTheme.set(theme);
    this.addToast(`Portal theme applied: ${theme.toUpperCase()}`, 'success');
  }

  setCardType(type: 'credit' | 'debit'): void {
    this.cardType.set(type);
    this.addToast(`Switched active view to ${type.toUpperCase()} Card`, 'info');
  }

  // Modals actions
  openTransferModal(): void {
    this.transferForm.reset({
      payeeName: '',
      accountNum: '',
      amount: ''
    });
    this.isTransferModalOpen.set(true);
  }

  closeTransferModal(): void {
    this.isTransferModalOpen.set(false);
  }

  openGoalModal(): void {
    this.goalForm.reset({
      goalName: this.goals().length ? this.goals()[0].name : '',
      amount: ''
    });
    this.isGoalModalOpen.set(true);
  }

  closeGoalModal(): void {
    this.isGoalModalOpen.set(false);
  }

  openCreateGoalModal(): void {
    this.createGoalForm.reset({
      newGoalName: '',
      targetAmount: '',
      goalColor: 'bg-primary'
    });
    this.isCreateGoalModalOpen.set(true);
  }

  closeCreateGoalModal(): void {
    this.isCreateGoalModalOpen.set(false);
  }

  // Submit operations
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
        this.live.touchSync();
      },
      error: (err) => {
        this.addToast(err.error?.message || 'Transfer failed. Check balance and inputs.', 'error');
      }
    });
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

  onCreateGoalSubmit(): void {
    if (this.createGoalForm.invalid) {
      this.createGoalForm.markAllAsTouched();
      return;
    }

    const { newGoalName, targetAmount, goalColor } = this.createGoalForm.value;

    this.customerService.createGoal(newGoalName, Number(targetAmount), goalColor).subscribe({
      next: () => {
        this.addToast(`Goal "${newGoalName}" has been successfully created!`, 'success');
        this.closeCreateGoalModal();
        this.refreshData();
      },
      error: (err) => {
        this.addToast(err.error?.message || 'Failed to create goal', 'error');
      }
    });
  }

  onApplyLoan(): void {
    if (this.loanForm.invalid) {
      return;
    }

    const amount = this.loanForm.get('loanAmount')?.value;
    const term = this.loanForm.get('loanTerm')?.value;
    const rate = this.loanForm.get('interestRate')?.value;

    this.customerService.applyLoan(amount, term, rate).subscribe({
      next: (res) => {
        this.addToast(res.message || 'Loan request submitted successfully', 'success');
        this.refreshData();
      },
      error: (err) => {
        this.addToast(err.error?.message || 'Loan application failed', 'error');
      }
    });
  }

  onProfileSubmit(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const { editName, editEmail } = this.profileForm.value;
    
    this.customerService.updateProfile(editName, editEmail).subscribe({
      next: (profile) => {
        this.userName.set(profile.name);
        this.userEmail.set(profile.email);
        this.addToast('Profile records updated successfully', 'success');
      },
      error: (err) => {
        this.addToast(err.error?.message || 'Profile update failed', 'error');
      }
    });
  }

  // Advisor Live Chat Messaging
  onSendChatMessage(): void {
    if (this.chatForm.invalid) {
      return;
    }

    const userText = this.chatForm.get('messageText')?.value;
    
    // Optimistically add client message locally
    const clientMsg: ChatMessage = {
      sender: 'client',
      text: userText,
      time: new Date()
    };
    this.chatMessages.update(curr => [...curr, clientMsg]);
    this.chatForm.reset();

    this.customerService.sendChatMessage(userText).subscribe({
      next: (reply) => {
        this.chatMessages.update(curr => [...curr, reply]);
        this.addToast("Sarah Jenkins dispatched a reply.", "info");
      },
      error: (err) => {
        this.addToast(err.error?.message || 'Failed to receive advisor reply', 'error');
      }
    });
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
