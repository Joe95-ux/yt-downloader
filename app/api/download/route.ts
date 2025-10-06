import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const url = searchParams.get('url');
    const format = searchParams.get('format');
    
    if (!url || !format) {
      return NextResponse.json({ error: 'URL and format are required' }, { status: 400 });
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

    // Try to get real video title by scraping YouTube page
    let videoTitle = `YouTube_Video_${videoId.substring(0, 8)}`;
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      });
      
      if (response.ok) {
        const html = await response.text();
        const titleMatch = html.match(/<title>([^<]+)<\/title>/);
        if (titleMatch) {
          videoTitle = titleMatch[1]
            .replace(' - YouTube', '')
            .trim()
            .replace(/[^\w\s-]/g, '') // Remove special characters
            .replace(/\s+/g, '_') // Replace spaces with underscores
            .substring(0, 50); // Limit length
        }
      }
    } catch (error) {
      console.error('Failed to get real title, using fallback:', error);
    }

    const fileExtension = format.toLowerCase();
    const filename = `${videoTitle}.${fileExtension}`;

    // For demo purposes, create a simple text file as download
    // In a real app, this would be the actual video/audio file
    const mockContent = `This is a mock ${format} file for demonstration purposes.
    
Video ID: ${videoId}
Video Title: ${videoTitle}
Format: ${format}
Filename: ${filename}

In a production application, this would be the actual video or audio file downloaded from YouTube.

This mock download demonstrates the UI and functionality of the YouTube downloader.`;

    // Set response headers for file download
    const headers = new Headers();
    headers.set('Content-Type', format === 'MP3' ? 'audio/mpeg' : 'video/mp4');
    headers.set('Content-Disposition', `attachment; filename="${filename}"`);
    headers.set('Cache-Control', 'no-cache');

    // Return the mock content as a response
    return new NextResponse(mockContent, {
      status: 200,
      headers
    });

  } catch (error) {
    console.error('Error initiating download:', error);
    return NextResponse.json({ 
      error: 'Failed to initiate download. Please try again.' 
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  // POST method not needed for this simplified approach
  return NextResponse.json({ error: 'Use GET method for downloads' }, { status: 405 });
}