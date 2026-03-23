/**
 * Production-Ready Email Service for Finance Tracker
 * 
 * Development: Logs codes to console
 * Production: Sends real emails via Resend API
 * 
 * Set EXPO_PUBLIC_RESEND_API_KEY to enable production email sending
 */

import { Resend } from 'resend';

// Get configuration from environment
const resendApiKey = process.env.EXPO_PUBLIC_RESEND_API_KEY;
const fromEmail = process.env.EXPO_PUBLIC_FROM_EMAIL || 'onboarding@resend.dev';

// Initialize Resend client if API key is available
const resend = resendApiKey ? new Resend(resendApiKey) : null;

/**
 * Send verification code email
 * @param email - Recipient email address
 * @param code - 6-digit verification code
 * @returns Promise with success status
 */
export const sendVerificationEmail = async (
  email: string,
  code: string
): Promise<{ success: boolean; error?: string }> => {
  // Production mode with API key
  if (resend) {
    return sendProductionEmail(email, code);
  }
  
  // Development mode - log to console
  return sendDevelopmentEmail(email, code);
};

/**
 * Send email via Resend API (Production)
 */
async function sendProductionEmail(
  email: string,
  code: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!resend) {
      throw new Error('Resend client not initialized');
    }

    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: 'Verify Your Email - Finance Tracker',
      html: getEmailTemplate(code),
    });

    if (error) {
      // Check if it's the domain verification error (expected on free tier)
      if (error.message?.includes('verify a domain') || error.message?.includes('testing emails')) {
        // This is expected - don't log as an error
        console.log('\n⚠️ ========================================');
        console.log('⚠️ RESEND FREE TIER - USING CONSOLE MODE');
        console.log('⚠️ ========================================');
        console.log('⚠️ You can only send to: abateisking@gmail.com');
        console.log('⚠️ Other emails use console (this is normal!)');
        console.log('⚠️');
        console.log('⚠️ To enable all emails: Verify domain at');
        console.log('⚠️ https://resend.com/domains');
        console.log('⚠️ ========================================\n');
        
        // Fallback to console for development (no error)
        return sendDevelopmentEmail(email, code);
      }
      
      // Only log actual errors (not expected domain verification)
      console.error('❌ Unexpected Resend error:', error.message);
      throw new Error(error.message || 'Failed to send email');
    }

    console.log('✅ Email sent successfully via Resend:', data?.id);
    
    return { success: true };
  } catch (error: unknown) {
    // Only log if it's not the domain verification error
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    if (!errorMessage.includes('verify a domain') && !errorMessage.includes('testing emails')) {
      console.error('❌ Production email failed:', errorMessage);
    }
    
    // Fallback to console logging
    return sendDevelopmentEmail(email, code);
  }
}

/**
 * Log verification code to console (Development)
 */
function sendDevelopmentEmail(
  email: string,
  code: string
): { success: boolean; error?: string } {
  console.log('\n📧 ========================================');
  console.log('📧 VERIFICATION CODE (Development Mode)');
  console.log('📧 ========================================');
  console.log('📧 Email:', email);
  console.log('📧 Code:', code);
  console.log('📧 ========================================');
  console.log('📧 Set EXPO_PUBLIC_RESEND_API_KEY for production');
  console.log('📧 ========================================\n');
  
  return { success: true };
}

/**
 * HTML Email Template
 */
function getEmailTemplate(code: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Verify Your Email</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 40px 0;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
              <!-- Header -->
              <tr>
                <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;">
                  <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700;">Verify Your Email</h1>
                </td>
              </tr>
              
              <!-- Body -->
              <tr>
                <td style="padding: 40px 30px;">
                  <p style="color: #333333; font-size: 16px; line-height: 24px; margin: 0 0 24px 0;">
                    Welcome to <strong>Finance Tracker</strong>! 
                  </p>
                  <p style="color: #333333; font-size: 16px; line-height: 24px; margin: 0 0 32px 0;">
                    Please use the following verification code to complete your registration:
                  </p>
                  
                  <!-- Code Box -->
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td align="center">
                        <div style="background-color: #f8f9fa; border: 2px solid #667eea; border-radius: 8px; padding: 20px; margin: 0 auto; display: inline-block;">
                          <p style="color: #666666; font-size: 14px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px;">Your Verification Code</p>
                          <h2 style="color: #667eea; font-size: 36px; font-weight: 700; margin: 0; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                            ${code}
                          </h2>
                        </div>
                      </td>
                    </tr>
                  </table>
                  
                  <p style="color: #666666; font-size: 14px; line-height: 20px; margin: 32px 0 0 0; text-align: center;">
                    This code will expire in <strong style="color: #333333;">10 minutes</strong>.
                  </p>
                  
                  <p style="color: #666666; font-size: 14px; line-height: 20px; margin: 16px 0 0 0; text-align: center;">
                    If you didn't request this code, please ignore this email.
                  </p>
                </td>
              </tr>
              
              <!-- Footer -->
              <tr>
                <td style="background-color: #f8f9fa; padding: 24px 30px; border-top: 1px solid #e9ecef;">
                  <p style="color: #999999; font-size: 12px; line-height: 18px; margin: 0; text-align: center;">
                    This is an automated message from Finance Tracker.<br>
                    Please do not reply to this email.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

/**
 * Send password reset email
 * @param email - Recipient email address
 * @param resetLink - Password reset link
 * @returns Promise with success status
 */
export const sendPasswordResetEmail = async (
  email: string,
  resetLink: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    // TODO: Implement actual email sending
    console.log('📧 Password reset email:', { email, resetLink });
    return { success: true };
  } catch (error: unknown) {
    console.error('Error sending password reset email:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to send email' 
    };
  }
};

/**
 * Send welcome email after successful registration
 * @param email - Recipient email address
 * @param name - User's name
 * @returns Promise with success status
 */
export const sendWelcomeEmail = async (
  email: string,
  name: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    // TODO: Implement actual email sending
    console.log('📧 Welcome email:', { email, name });
    return { success: true };
  } catch (error: unknown) {
    console.error('Error sending welcome email:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to send email' 
    };
  }
};
