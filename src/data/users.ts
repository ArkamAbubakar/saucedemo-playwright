/**
 * Built-in Sauce Demo accounts. Each models a different system behaviour.
 * Credentials are public demo values, but can be overridden via env for other environments.
 */
export const PASSWORD = process.env.SAUCE_PASSWORD ?? 'secret_sauce';

export const USERS = {
  standard: 'standard_user',
  lockedOut: 'locked_out_user',
  problem: 'problem_user',
  performanceGlitch: 'performance_glitch_user',
  error: 'error_user',
  visual: 'visual_user',
} as const;

export type Username = (typeof USERS)[keyof typeof USERS];

/** Exact error copy shown by the app — asserted verbatim so copy regressions are caught. */
export const LOGIN_ERRORS = {
  usernameRequired: 'Epic sadface: Username is required',
  passwordRequired: 'Epic sadface: Password is required',
  invalidCredentials: 'Epic sadface: Username and password do not match any user in this service',
  lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
  notLoggedIn: (path: string) =>
    `Epic sadface: You can only access '${path}' when you are logged in.`,
} as const;

export const CHECKOUT_ERRORS = {
  firstNameRequired: 'Error: First Name is required',
  lastNameRequired: 'Error: Last Name is required',
  postalCodeRequired: 'Error: Postal Code is required',
} as const;

export interface CustomerInfo {
  firstName: string;
  lastName: string;
  postalCode: string;
}

export const DEFAULT_CUSTOMER: CustomerInfo = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  postalCode: '54000',
};
