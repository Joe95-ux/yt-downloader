import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    
    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    // Validate YouTube URL
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/;
    if (!youtubeRegex.test(url)) {
      return NextResponse.json({ error: 'Invalid YouTube URL' }, { status: 400 });
    }

    // In a real implementation, you would use ytdl-core here
    // For now, we'll return mock data
    const mockVideoInfo = {
      title: "Sample YouTube Video Title",
      author: "Sample Channel",
      duration: "10:30",
      thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg",
      formats: [
        { quality: "1080p", format: "MP4", size: "150 MB", itag: 137 },
        { quality: "720p", format: "MP4", size: "100 MB", itag: 136 },
        { quality: "480p", format: "MP4", size: "60 MB", itag: 135 },
        { quality: "360p", format: "MP4", size: "40 MB", itag: 134 },
        { quality: "Audio Only", format: "MP3", size: "8 MB", itag: 140 },
      ]
    };

    return NextResponse.json(mockVideoInfo);
  } catch (error) {
    console.error('Error fetching video info:', error);
    return NextResponse.json({ error: 'Failed to fetch video information' }, { status: 500 });
  }
}
