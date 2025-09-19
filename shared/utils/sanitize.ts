/**
 * Input sanitization utilities to prevent XSS and injection attacks
 */

/**
 * Sanitize text input by removing/encoding dangerous characters
 */
export function sanitizeText(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  return input
    .replace(/[<>]/g, '') // Remove < and > to prevent HTML injection
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
}

/**
 * Sanitize HTML content
 */
export function sanitizeHtml(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

/**
 * Sanitize log input to prevent log injection
 */
export function sanitizeLog(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  return input
    .replace(/[\r\n]/g, '') // Remove newlines
    .replace(/\t/g, ' ') // Replace tabs with spaces
    .substring(0, 1000); // Limit length
}

/**
 * Validate and sanitize email
 */
export function sanitizeEmail(email: string): string {
  if (!email || typeof email !== 'string') return '';
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const sanitized = email.toLowerCase().trim();
  
  return emailRegex.test(sanitized) ? sanitized : '';
}

/**
 * Sanitize URL to prevent malicious redirects
 */
export function sanitizeUrl(url: string): string {
  if (!url || typeof url !== 'string') return '';
  
  // Allow only http, https, and relative URLs
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/')) {
    return url.replace(/javascript:/gi, '').replace(/data:/gi, '');
  }
  
  return '';
}