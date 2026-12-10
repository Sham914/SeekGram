/**
 * Custom error classes and error handling utilities
 */

export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
    Object.setPrototypeOf(this, AppError.prototype);
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      statusCode: this.statusCode,
      details: this.details,
    };
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, 'VALIDATION_ERROR', 400, details);
    this.name = 'ValidationError';
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 'AUTHENTICATION_ERROR', 401);
    this.name = 'AuthenticationError';
    Object.setPrototypeOf(this, AuthenticationError.prototype);
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 'AUTHORIZATION_ERROR', 403);
    this.name = 'AuthorizationError';
    Object.setPrototypeOf(this, AuthorizationError.prototype);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 'NOT_FOUND', 404);
    this.name = 'NotFoundError';
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests', public retryAfter?: number) {
    super(message, 'RATE_LIMIT_ERROR', 429);
    this.name = 'RateLimitError';
    Object.setPrototypeOf(this, RateLimitError.prototype);
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, 'DATABASE_ERROR', 500, details);
    this.name = 'DatabaseError';
    Object.setPrototypeOf(this, DatabaseError.prototype);
  }
}

export class StorageError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, 'STORAGE_ERROR', 500, details);
    this.name = 'StorageError';
    Object.setPrototypeOf(this, StorageError.prototype);
  }
}

/**
 * Parse Supabase error into AppError
 */
export function parseSupabaseError(error: any): AppError {
  // Handle specific PostgreSQL error codes
  if (error.code) {
    switch (error.code) {
      case '23505': // unique_violation
        return new ValidationError('This record already exists', {
          constraint: error.details,
        });
      case '23503': // foreign_key_violation
        return new ValidationError('Referenced record does not exist', {
          constraint: error.details,
        });
      case '23514': // check_violation
        return new ValidationError('Data validation failed', {
          constraint: error.details,
        });
      case '42501': // insufficient_privilege
        return new AuthorizationError('Insufficient database permissions');
      case 'PGRST116': // Row Level Security violation
        return new AuthorizationError('Access denied by security policy');
      case '42P01': // undefined_table
        return new DatabaseError('Database table not found');
    }
  }

  // Handle Supabase auth errors
  if (error.message) {
    const message = error.message.toLowerCase();
    
    if (message.includes('invalid login credentials') || message.includes('invalid email or password')) {
      return new AuthenticationError('Invalid email or password');
    }
    
    if (message.includes('email not confirmed')) {
      return new AuthenticationError('Please verify your email before logging in');
    }
    
    if (message.includes('user already registered')) {
      return new ValidationError('This email is already registered');
    }
    
    if (message.includes('rate limit')) {
      return new RateLimitError('Too many requests. Please try again later.');
    }
    
    if (message.includes('not found')) {
      return new NotFoundError();
    }
  }

  // Generic database error
  return new DatabaseError(error.message || 'Database operation failed', error);
}

/**
 * Handle async operations with proper error handling
 */
export async function handleAsync<T>(
  promise: Promise<T>
): Promise<[T | null, AppError | null]> {
  try {
    const data = await promise;
    return [data, null];
  } catch (error) {
    if (error instanceof AppError) {
      return [null, error];
    }
    
    // Parse Supabase errors
    if (error && typeof error === 'object' && 'code' in error) {
      return [null, parseSupabaseError(error)];
    }
    
    // Generic error
    const appError = new AppError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      'UNKNOWN_ERROR',
      500
    );
    return [null, appError];
  }
}

/**
 * Error response formatter for API routes
 */
export interface ErrorResponse {
  error: {
    message: string;
    code: string;
    statusCode: number;
    details?: unknown;
  };
}

export function formatErrorResponse(error: AppError | Error): ErrorResponse {
  if (error instanceof AppError) {
    return {
      error: {
        message: error.message,
        code: error.code,
        statusCode: error.statusCode,
        details: error.details,
      },
    };
  }

  return {
    error: {
      message: error.message || 'An unexpected error occurred',
      code: 'UNKNOWN_ERROR',
      statusCode: 500,
    },
  };
}

/**
 * User-friendly error messages
 */
export function getUserFriendlyMessage(error: AppError | Error): string {
  if (error instanceof ValidationError) {
    return error.message;
  }
  
  if (error instanceof AuthenticationError) {
    return 'Please log in to continue';
  }
  
  if (error instanceof AuthorizationError) {
    return 'You do not have permission to perform this action';
  }
  
  if (error instanceof NotFoundError) {
    return error.message;
  }
  
  if (error instanceof RateLimitError) {
    return 'You are making too many requests. Please wait a moment and try again.';
  }
  
  if (error instanceof DatabaseError) {
    return 'A database error occurred. Please try again later.';
  }
  
  if (error instanceof StorageError) {
    return 'Failed to upload file. Please try again.';
  }
  
  return 'An unexpected error occurred. Please try again.';
}

/**
 * Log error with context
 */
export function logError(error: Error, context?: Record<string, unknown>): void {
  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', error);
    if (context) {
      console.error('Context:', context);
    }
  }
  
  // In production, you would send this to a logging service
  // e.g., Sentry, LogRocket, etc.
}
