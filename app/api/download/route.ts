import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const url = searchParams.get('url');
    const format = searchParams.get('format');
    const quality = searchParams.get('quality');
    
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
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate, br',
          'DNT': '1',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
        }
      });
      
      if (response.ok) {
        const html = await response.text();
        
        // Try multiple title extraction patterns
        const titlePatterns = [
          /<title>([^<]+)<\/title>/,
          /"title":"([^"]+)"/,
          /"videoDetails":\{"title":"([^"]+)"/
        ];
        
        for (const pattern of titlePatterns) {
          const match = html.match(pattern);
          if (match && match[1]) {
            videoTitle = match[1]
              .replace(' - YouTube', '')
              .trim()
              .replace(/[^\w\s-]/g, '') // Remove special characters
              .replace(/\s+/g, '_') // Replace spaces with underscores
              .substring(0, 50); // Limit length
            break;
          }
        }
      }
    } catch (error) {
      console.error('Failed to get real title, using fallback:', error);
    }

    const fileExtension = format.toLowerCase();
    const filename = `${videoTitle}.${fileExtension}`;

    // Get actual video duration from the page to calculate realistic file size
    let actualDuration = 300; // Default 5 minutes
    try {
      // Try oEmbed API first for basic info
      const oEmbedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
      const oEmbedResponse = await fetch(oEmbedUrl);
      
      if (oEmbedResponse.ok) {
        // Get duration from page scraping
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate, br',
            'DNT': '1',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1',
          }
        });
        
        if (response.ok) {
          const html = await response.text();
          
          // Extract duration with improved patterns
          const durationPatterns = [
            /"lengthSeconds":"(\d+)"/,
            /"duration":"PT(\d+)S"/,
            /"approxDurationMs":"(\d+)"/,
            /"videoDetails":\{"lengthSeconds":"(\d+)"/
          ];
          
          for (const pattern of durationPatterns) {
            const match = html.match(pattern);
            if (match && match[1]) {
              const duration = parseInt(match[1]);
              if (pattern.source.includes('Ms')) {
                actualDuration = Math.floor(duration / 1000);
              } else {
                actualDuration = duration;
              }
              break;
            }
          }
        }
      } else {
        // Fallback to direct page scraping
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate, br',
            'DNT': '1',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1',
          }
        });
        
        if (response.ok) {
          const html = await response.text();
          
          const durationPatterns = [
            /"lengthSeconds":"(\d+)"/,
            /"duration":"PT(\d+)S"/,
            /"approxDurationMs":"(\d+)"/
          ];
          
          for (const pattern of durationPatterns) {
            const match = html.match(pattern);
            if (match && match[1]) {
              const duration = parseInt(match[1]);
              if (pattern.source.includes('Ms')) {
                actualDuration = Math.floor(duration / 1000);
              } else {
                actualDuration = duration;
              }
              break;
            }
          }
        }
      }
    } catch (error) {
      console.error('Failed to get actual duration, using default:', error);
    }

    // Calculate realistic file size based on actual duration and quality
    const baseRates = {
      '1080p': { video: 8000, audio: 128 },
      '720p': { video: 5000, audio: 128 },
      '480p': { video: 2500, audio: 128 },
      '360p': { video: 1000, audio: 128 },
      'Audio Only': { video: 0, audio: 192 }
    };
    
    // Use the quality parameter passed from frontend, or fallback to format detection
    const detectedQuality = quality || (format.includes('1080') ? '1080p' : 
                   format.includes('720') ? '720p' :
                   format.includes('480') ? '480p' :
                   format.includes('360') ? '360p' : 'Audio Only');
    
    const rates = baseRates[detectedQuality as keyof typeof baseRates] || baseRates['720p'];
    const totalRate = rates.video + rates.audio;
    const sizeInBytes = Math.floor((totalRate * actualDuration * 1000) / 8); // Convert kbps to bytes
    
    // Create a more realistic mock file with proper size and structure
    const headerSize = 1024; // 1KB header
    const contentSize = Math.max(sizeInBytes - headerSize, 0);
    
    // Create header with metadata
    const header = Buffer.alloc(headerSize, 0);
    const headerText = `YouTube Downloader - Mock ${format} File
Video Title: ${videoTitle}
Video ID: ${videoId}
Format: ${format}
Quality: ${detectedQuality}
Duration: ${Math.floor(actualDuration / 60)}:${(actualDuration % 60).toString().padStart(2, '0')}
File Size: ${Math.round(sizeInBytes / 1024 / 1024)} MB
Downloaded: ${new Date().toISOString()}

This is a demonstration file created by the YouTube Downloader.
In a production application, this would contain the actual video/audio data.

File structure:
- Header: ${headerSize} bytes
- Content: ${contentSize} bytes
- Total: ${sizeInBytes} bytes

The actual video/audio content would be stored in the content section.
`;
    
    header.write(headerText, 0, Math.min(headerText.length, headerSize));
    
    // Create content section with realistic data pattern
    const content = Buffer.alloc(contentSize, 0);
    
    // Fill with a pattern that simulates video/audio data
    for (let i = 0; i < contentSize; i += 4) {
      const pattern = (i / 4) % 256;
      content.writeUInt32LE(pattern, i);
    }
    
    const finalContent = Buffer.concat([header, content]);

    // Set response headers for file download
    const headers = new Headers();
    headers.set('Content-Type', format === 'MP3' ? 'audio/mpeg' : 'video/mp4');
    headers.set('Content-Disposition', `attachment; filename="${filename}"`);
    headers.set('Content-Length', finalContent.length.toString());
    headers.set('Cache-Control', 'no-cache');

    // Return the mock content as a response
    return new NextResponse(finalContent, {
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