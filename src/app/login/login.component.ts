import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  // Signalling state
  showPassword = signal(false);
  isLoading = signal(false);
  loginError = signal<string | null>(null);
  loginSuccess = signal(false);

  // Form Group
  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rememberMe: [false]
  });

  togglePasswordVisibility(): void {
    this.showPassword.update(val => !val);
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.loginError.set(null);

    const { email, password } = this.loginForm.value;
    
    this.auth.login(email, password).subscribe({
      next: (session) => {
        this.loginSuccess.set(true);
        this.isLoading.set(false);
        
        setTimeout(() => {
          let targetRoute = '/customer';
          if (session.role === 'Super Admin') {
            targetRoute = '/admin';
          } else if (session.role === 'Wealth Manager') {
            targetRoute = '/manager';
          }
          this.router.navigate([targetRoute]);
        }, 1500);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.loginError.set(err.error?.message || 'Login failed. Invalid credentials.');
      }
    });
  }
}
