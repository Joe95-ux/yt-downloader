# YouTube Downloader Setup Guide

## API Configuration Options

### Option 1: YouTube Data API v3 (Recommended for Production)

1. **Get YouTube API Key:**
   - Go to [Google Cloud Console](https://console.developers.google.com/)
   - Create a new project or select existing one
   - Enable "YouTube Data API v3"
   - Create credentials (API Key)
   - Copy your API key

2. **Configure Environment Variables:**
   ```bash
   # Create .env.local file in your project root
   YOUTUBE_API_KEY=your_api_key_here
   ```

3. **Update API Route:**
   - Use `/api/video-info-youtube-api` instead of `/api/video-info`
   - This provides more reliable video information

### Option 2: Current Method (No API Key Required)

The current setup uses `@distube/ytdl-core` which:
- ✅ No API key required
- ✅ Works for most public videos
- ❌ Can break when YouTube updates
- ❌ May not work with private/age-restricted content

### Option 3: Hybrid Approach

Use the current method with better error handling:
- Tries `@distube/ytdl-core` first
- Falls back to error message if it fails
- More user-friendly error messages

## Current Status

Your app is currently using **Option 3** (Hybrid Approach) which:
- Works for most videos without API keys
- Provides clear error messages when it fails
- Is the most user-friendly for development

## For Production Deployment

If you plan to deploy this publicly, consider:
1. **YouTube Data API v3** for reliable video info
2. **Rate limiting** to avoid hitting API quotas
3. **Error handling** for various edge cases
4. **Terms of Service compliance**

## Testing

The current setup should work for most public YouTube videos. If you encounter issues:
1. Try different video URLs
2. Check if the video is public and not age-restricted
3. Consider implementing the YouTube Data API v3 option
