/**
 * Poll Input Validation Utilities
 * Provides comprehensive input validation and sanitization
 */

import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

// Create DOMPurify instance for server-side sanitization
const window = new JSDOM('').window;
const purify = DOMPurify(window);

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  sanitizedData?: any;
}

export interface PollInput {
  question: string;
  options: string[];
}

/**
 * Validate and sanitize poll question
 */
export function validateQuestion(question: string): { isValid: boolean; error?: string; sanitized?: string } {
  if (!question || typeof question !== 'string') {
    return { isValid: false, error: 'Question is required' };
  }

  const trimmed = question.trim();
  
  if (trimmed.length < 3) {
    return { isValid: false, error: 'Question must be at least 3 characters long' };
  }
  
  if (trimmed.length > 500) {
    return { isValid: false, error: 'Question must be less than 500 characters' };
  }

  // Check for potentially malicious content
  if (containsMaliciousContent(trimmed)) {
    return { isValid: false, error: 'Question contains invalid characters' };
  }

  // Sanitize HTML content
  const sanitized = purify.sanitize(trimmed, { 
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: []
  });

  return { isValid: true, sanitized };
}

/**
 * Validate and sanitize poll options
 */
export function validateOptions(options: string[]): { isValid: boolean; error?: string; sanitized?: string[] } {
  if (!Array.isArray(options)) {
    return { isValid: false, error: 'Options must be an array' };
  }

  const validOptions = options.filter(option => 
    option && typeof option === 'string' && option.trim().length > 0
  );

  if (validOptions.length < 2) {
    return { isValid: false, error: 'At least 2 options are required' };
  }

  if (validOptions.length > 10) {
    return { isValid: false, error: 'Maximum 10 options allowed' };
  }

  // Check for duplicate options
  const uniqueOptions = new Set(validOptions.map(opt => opt.trim().toLowerCase()));
  if (uniqueOptions.size !== validOptions.length) {
    return { isValid: false, error: 'Duplicate options are not allowed' };
  }

  // Validate and sanitize each option
  const sanitizedOptions: string[] = [];
  for (const option of validOptions) {
    const trimmed = option.trim();
    
    if (trimmed.length > 200) {
      return { isValid: false, error: 'Each option must be less than 200 characters' };
    }

    if (containsMaliciousContent(trimmed)) {
      return { isValid: false, error: 'Options contain invalid characters' };
    }

    // Sanitize HTML content
    const sanitized = purify.sanitize(trimmed, { 
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: []
    });

    sanitizedOptions.push(sanitized);
  }

  return { isValid: true, sanitized: sanitizedOptions };
}

/**
 * Comprehensive poll validation
 */
export function validatePollInput(input: PollInput): ValidationResult {
  const errors: string[] = [];

  // Validate question
  const questionResult = validateQuestion(input.question);
  if (!questionResult.isValid) {
    errors.push(questionResult.error!);
  }

  // Validate options
  const optionsResult = validateOptions(input.options);
  if (!optionsResult.isValid) {
    errors.push(optionsResult.error!);
  }

  if (errors.length > 0) {
    return {
      isValid: false,
      errors
    };
  }

  return {
    isValid: true,
    errors: [],
    sanitizedData: {
      question: questionResult.sanitized!,
      options: optionsResult.sanitized!
    }
  };
}

/**
 * Check for potentially malicious content
 */
function containsMaliciousContent(text: string): boolean {
  // Check for script tags
  if (/<script/i.test(text)) return true;
  
  // Check for javascript: protocol
  if (/javascript:/i.test(text)) return true;
  
  // Check for data: protocol
  if (/data:/i.test(text)) return true;
  
  // Check for vbscript: protocol
  if (/vbscript:/i.test(text)) return true;
  
  // Check for on* event handlers
  if (/on\w+\s*=/i.test(text)) return true;
  
  // Check for SQL injection patterns
  const sqlPatterns = [
    /(\bunion\b.*\bselect\b)/i,
    /(\bselect\b.*\bfrom\b)/i,
    /(\binsert\b.*\binto\b)/i,
    /(\bupdate\b.*\bset\b)/i,
    /(\bdelete\b.*\bfrom\b)/i,
    /(\bdrop\b.*\btable\b)/i,
    /(\balter\b.*\btable\b)/i
  ];
  
  return sqlPatterns.some(pattern => pattern.test(text));
}

/**
 * Validate poll ID format
 */
export function validatePollId(id: string): { isValid: boolean; error?: string } {
  if (!id || typeof id !== 'string') {
    return { isValid: false, error: 'Poll ID is required' };
  }

  // Check if it's a valid UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  
  if (!uuidRegex.test(id)) {
    return { isValid: false, error: 'Invalid poll ID format' };
  }

  return { isValid: true };
}

/**
 * Sanitize user input for display
 */
export function sanitizeForDisplay(input: string): string {
  return purify.sanitize(input, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong'],
    ALLOWED_ATTR: []
  });
}

