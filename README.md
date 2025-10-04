# YouTube Downloader

A modern YouTube downloader built with Next.js, TypeScript, and shadcn/ui components. Download YouTube videos and playlists with a beautiful, responsive interface.

## Features

- 🎥 **Single Video Download** - Download individual YouTube videos in multiple formats and qualities
- 🎵 **Audio Extraction** - Extract audio from videos in MP3 format
- 📱 **Responsive Design** - Works perfectly on desktop and mobile devices
- 📊 **Download History** - Track your downloaded videos with a built-in history feature
- 🎨 **Modern UI** - Beautiful interface built with shadcn/ui components
- ⚡ **Fast & Efficient** - Optimized for performance and user experience

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Icons**: Lucide React
- **State Management**: React Hooks

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd yt-downloader
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. **Enter YouTube URL**: Paste any YouTube video URL in the input field
2. **Get Video Info**: Click "Get Info" to fetch video details and available formats
3. **Choose Format**: Select your preferred quality and format (MP4/MP3)
4. **Download**: Click the download button to start downloading
5. **View History**: Check your download history in the History tab

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── video-info/route.ts    # API endpoint for fetching video info
│   │   └── download/route.ts      # API endpoint for download handling
│   ├── globals.css                # Global styles
│   ├── layout.tsx                 # Root layout
│   └── page.tsx                   # Main application page
├── components/
│   ├── ui/                        # shadcn/ui components
│   └── DownloadHistory.tsx        # Download history component
└── lib/
    └── utils.ts                   # Utility functions
```

## API Endpoints

### GET /api/video-info
Fetches video information from YouTube URL.

**Request Body:**
```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID"
}
```

**Response:**
```json
{
  "title": "Video Title",
  "author": "Channel Name",
  "duration": "10:30",
  "thumbnail": "thumbnail_url",
  "formats": [
    {
      "quality": "1080p",
      "format": "MP4",
      "size": "150 MB",
      "itag": 137
    }
  ]
}
```

### POST /api/download
Initiates video download.

**Request Body:**
```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "format": "MP4",
  "itag": 137
}
```

## Features in Detail

### Download Formats
- **Video**: 1080p, 720p, 480p, 360p
- **Audio**: MP3 format for audio-only downloads
- **Size Estimation**: Approximate file sizes for each format

### Download History
- **Persistent Storage**: Downloads saved in browser localStorage
- **Quick Access**: Re-download previous videos
- **Management**: Remove individual downloads or clear entire history

### Responsive Design
- **Mobile-First**: Optimized for mobile devices
- **Desktop**: Enhanced experience on larger screens
- **Dark Mode**: Built-in dark mode support

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Adding New Features

1. Create new components in the `components/` directory
2. Add API routes in `app/api/`
3. Update the main page in `app/page.tsx`
4. Test thoroughly across different devices

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Disclaimer

This tool is for educational purposes only. Please respect YouTube's Terms of Service and only download content you have permission to download.
