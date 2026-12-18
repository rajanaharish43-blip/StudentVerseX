import { describe, expect, it } from 'vitest';
import { normalizeEmail, validateEmail } from '../utils/validation';

describe('Email format validation', () => {
  it('normalizes whitespace and casing', () => {
    expect(normalizeEmail('  Student.Name@University.EDU  ')).toBe('student.name@university.edu');
  });

  it('accepts valid academic and standard emails', () => {
    expect(validateEmail('aarav.sharma@nit.edu.in')).toEqual({
      valid: true,
      email: 'aarav.sharma@nit.edu.in',
      error: '',
    });
    expect(validateEmail('user+cs101@gmail.com').valid).toBe(true);
  });

  it('rejects missing @, missing domain extension, spaces, and double dots with clear errors', () => {
    expect(validateEmail('').valid).toBe(false);
    expect(validateEmail('student.university.edu')).toMatchObject({
      valid: false,
      error: expect.stringMatching(/@/),
    });
    expect(validateEmail('student@localhost')).toMatchObject({
      valid: false,
      error: expect.stringMatching(/domain/i),
    });
    expect(validateEmail('stu dent@gmail.com').valid).toBe(false);
    expect(validateEmail('stu..dent@gmail.com').valid).toBe(false);
    expect(validateEmail('student@domain.123').valid).toBe(false);
  });
});
