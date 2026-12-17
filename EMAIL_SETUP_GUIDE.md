# Email Configuration Guide for Password Reset

## Overview
The Naashpati e-commerce platform uses Gmail SMTP to send password reset emails. To enable this feature, you need to configure Gmail credentials in the `.env` file.

## Steps to Configure Gmail SMTP

### 1. Enable 2-Factor Authentication on Gmail
- Go to [Google Account Security](https://myaccount.google.com/security)
- Enable 2-Step Verification if not already enabled

### 2. Generate App Password
- Visit [Google App Passwords](https://myaccount.google.com/apppasswords)
- Select "Mail" and "Windows Computer" (or your device)
- Google will generate a 16-character app-specific password
- Copy this password (you'll use it in step 4)

### 3. Update .env File
Open `backend/.env` and update these fields:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_EMAIL=your_email@gmail.com        # Your Gmail address
SMTP_PASSWORD=your_16_char_app_password # App password from step 2
FROM_NAME=Naashpati                     # Sender name
FROM_EMAIL=noreply@naashpati.com        # Sender email (can be any email)
```

### Example Configuration
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_EMAIL=mystore@gmail.com
SMTP_PASSWORD=abcd efgh ijkl mnop
FROM_NAME=Naashpati Store
FROM_EMAIL=support@naashpati-store.com
```

### 4. Restart Backend Server
After updating `.env`, restart the backend:
```bash
cd backend
npm run dev
```

### 5. Test Password Reset
1. Go to the login page
2. Click "Forgot Password"
3. Enter your email address
4. Check your email for the reset link

## Troubleshooting

### "Email could not be sent" Error
**Possible causes:**
1. SMTP credentials not configured (still showing placeholder values)
2. Gmail app password is incorrect
3. 2-Factor Authentication not enabled on Gmail account
4. Less secure app access is blocked

**Solution:**
- Verify all credentials in `.env` are correct
- Check backend console logs for detailed error messages
- Ensure 2FA is enabled before generating app password
- Use app-specific password, not your regular Gmail password

### Configuration Check
If you see this in the backend console:
```
Email configuration missing. Please configure SMTP_HOST, SMTP_PORT, SMTP_EMAIL, SMTP_PASSWORD, and FROM_EMAIL in .env file.
```
→ One or more SMTP environment variables are missing or empty.

If you see:
```
SMTP credentials are still placeholder values. Please configure real Gmail credentials in the .env file.
```
→ Replace `your_email@gmail.com` and `your_app_password` with real values.

## Alternative Email Providers

If you prefer to use a different email provider, modify the SMTP settings:

### SendGrid
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_EMAIL=apikey
SMTP_PASSWORD=SG.your_sendgrid_api_key
```

### Microsoft Outlook
```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_EMAIL=your_email@outlook.com
SMTP_PASSWORD=your_outlook_password
```

### AWS SES
```env
SMTP_HOST=email-smtp.region.amazonaws.com
SMTP_PORT=587
SMTP_EMAIL=your_ses_smtp_username
SMTP_PASSWORD=your_ses_smtp_password
```

## Security Notes
- Never commit `.env` file to version control
- Use app-specific passwords instead of your main password
- Keep credentials confidential and rotate regularly
- Consider using environment variable management tools in production

## Production Deployment
For production:
1. Use a dedicated email service account
2. Enable email authentication (SPF, DKIM, DMARC)
3. Consider using transactional email services like SendGrid or Mailgun for better deliverability
4. Monitor email delivery logs
5. Implement email templates with HTML formatting
