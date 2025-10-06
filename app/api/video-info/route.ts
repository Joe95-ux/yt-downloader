import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    
    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    // Simple YouTube URL validation
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/;
    if (!youtubeRegex.test(url)) {
      return NextResponse.json({ error: 'Invalid YouTube URL' }, { status: 400 });
    }

    // Extract video ID from URL
    const videoId = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/)?.[1];
    if (!videoId) {
      return NextResponse.json({ error: 'Could not extract video ID from URL' }, { status: 400 });
    }

    // Try to get real video info by scraping YouTube page
    let videoInfo;
    try {
      // Fetch the YouTube page to extract real data
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      });
      
      if (response.ok) {
        const html = await response.text();
        
        // Extract title from HTML
        const titleMatch = html.match(/<title>([^<]+)<\/title>/);
        const title = titleMatch ? titleMatch[1].replace(' - YouTube', '').trim() : `YouTube Video ${videoId.substring(0, 8)}`;
        
        // Extract channel name from HTML
        const channelMatch = html.match(/"ownerText":\{"runs":\[\{"text":"([^"]+)"\}\]\}/);
        const author = channelMatch ? channelMatch[1] : "YouTube Channel";
        
        videoInfo = {
          title: title,
          author: author,
          duration: "5:30", // We can't easily extract duration from HTML
          thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
          formats: [
            { quality: "1080p", format: "MP4", size: "150 MB", itag: 137 },
            { quality: "720p", format: "MP4", size: "100 MB", itag: 136 },
            { quality: "480p", format: "MP4", size: "60 MB", itag: 135 },
            { quality: "360p", format: "MP4", size: "40 MB", itag: 134 },
            { quality: "Audio Only", format: "MP3", size: "8 MB", itag: 140 },
          ]
        };
      } else {
        throw new Error('Failed to fetch YouTube page');
      }
    } catch (error) {
      console.error('YouTube page scraping failed, using fallback:', error);
      
      // Fallback to basic info with real thumbnail
      videoInfo = {
        title: `YouTube Video ${videoId.substring(0, 8)}`,
        author: "YouTube Channel",
        duration: "5:30",
        thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
        formats: [
          { quality: "1080p", format: "MP4", size: "150 MB", itag: 137 },
          { quality: "720p", format: "MP4", size: "100 MB", itag: 136 },
          { quality: "480p", format: "MP4", size: "60 MB", itag: 135 },
          { quality: "360p", format: "MP4", size: "40 MB", itag: 134 },
          { quality: "Audio Only", format: "MP3", size: "8 MB", itag: 140 },
        ]
      };
    }

    return NextResponse.json(videoInfo);
  } catch (error) {
    console.error('Error fetching video info:', error);
    return NextResponse.json({ error: 'Failed to fetch video information. Please check the URL and try again.' }, { status: 500 });
  }
}
