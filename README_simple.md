# Global Daily Jobs - Secure Cloud Bot

Secure Telegram onboarding bot for Global Daily Jobs service.

## Files:
- `cloud_bot_secure.js` - Main bot code (NO hardcoded tokens)
- `cloud_package.json` - Dependencies

## Security:
- Uses environment variables for tokens
- No secrets in code
- Safe for public GitHub

## Deployment:
Deploy to Oracle Cloud Free Tier VM.

## Environment Variables:
- `BOT_TOKEN` - Telegram bot token (set in cloud)
- `ADMIN_ID` - Your Telegram numeric ID