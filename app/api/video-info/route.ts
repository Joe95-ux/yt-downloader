import { NextRequest, NextResponse } from 'next/server';

// Helper function to format duration from seconds
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

// Helper function to calculate realistic file sizes based on quality and duration
function calculateFileSize(quality: string, durationSeconds: number, format: string): string {
  const baseRates = {
    '1080p': { video: 8000, audio: 128 }, // kbps
    '720p': { video: 5000, audio: 128 },
    '480p': { video: 2500, audio: 128 },
    '360p': { video: 1000, audio: 128 },
    'Audio Only': { video: 0, audio: 192 }
  };
  
  const rates = baseRates[quality as keyof typeof baseRates] || baseRates['720p'];
  const totalRate = rates.video + rates.audio;
  const sizeInMB = (totalRate * durationSeconds) / (8 * 1024); // Convert kbps to MB
  
  if (sizeInMB < 1) {
    return `${Math.round(sizeInMB * 1024)} KB`;
  } else if (sizeInMB < 1024) {
    return `${Math.round(sizeInMB)} MB`;
  } else {
    return `${(sizeInMB / 1024).toFixed(1)} GB`;
  }
}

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

    // Try multiple methods to get real video info
    let videoInfo;
    
    // Method 1: Try YouTube oEmbed API first (most reliable for basic info)
    try {
      const oEmbedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
      const oEmbedResponse = await fetch(oEmbedUrl);
      
      if (oEmbedResponse.ok) {
        const oEmbedData = await oEmbedResponse.json();
        
        // Get additional info by scraping the page
        const pageResponse = await fetch(url, {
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
        
        let durationSeconds = 330; // Default 5:30
        let author = oEmbedData.author_name || "YouTube Channel";
        
        if (pageResponse.ok) {
          const html = await pageResponse.text();
          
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
                durationSeconds = Math.floor(duration / 1000);
              } else {
                durationSeconds = duration;
              }
              break;
            }
          }
          
          // Try to get better channel name
          const channelPatterns = [
            /"ownerText":\{"runs":\[\{"text":"([^"]+)"\}\]\}/,
            /"channelName":"([^"]+)"/,
            /"author":"([^"]+)"/,
            /"uploader":"([^"]+)"/
          ];
          
          for (const pattern of channelPatterns) {
            const match = html.match(pattern);
            if (match && match[1]) {
              author = match[1];
              break;
            }
          }
        }
        
        const duration = formatDuration(durationSeconds);
        
        // Calculate realistic file sizes based on actual duration
        const formats = [
          { 
            quality: "1080p", 
            format: "MP4", 
            size: calculateFileSize("1080p", durationSeconds, "MP4"), 
            itag: 137 
          },
          { 
            quality: "720p", 
            format: "MP4", 
            size: calculateFileSize("720p", durationSeconds, "MP4"), 
            itag: 136 
          },
          { 
            quality: "480p", 
            format: "MP4", 
            size: calculateFileSize("480p", durationSeconds, "MP4"), 
            itag: 135 
          },
          { 
            quality: "360p", 
            format: "MP4", 
            size: calculateFileSize("360p", durationSeconds, "MP4"), 
            itag: 134 
          },
          { 
            quality: "Audio Only", 
            format: "MP3", 
            size: calculateFileSize("Audio Only", durationSeconds, "MP3"), 
            itag: 140 
          },
        ];
        
        videoInfo = {
          title: oEmbedData.title || `YouTube Video ${videoId.substring(0, 8)}`,
          author: author,
          duration: duration,
          thumbnail: oEmbedData.thumbnail_url || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
          formats: formats
        };
      } else {
        throw new Error('oEmbed API failed');
      }
    } catch (error) {
      console.error('oEmbed method failed, trying direct page scraping:', error);
      
      // Method 2: Direct page scraping fallback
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
          
          // Extract title with improved patterns
          let title = `YouTube Video ${videoId.substring(0, 8)}`;
          const titlePatterns = [
            /<title>([^<]+)<\/title>/,
            /"title":"([^"]+)"/,
            /"videoDetails":\{"title":"([^"]+)"/
          ];
          
          for (const pattern of titlePatterns) {
            const match = html.match(pattern);
            if (match && match[1]) {
              title = match[1].replace(' - YouTube', '').trim();
              break;
            }
          }
          
          // Extract channel name
          let author = "YouTube Channel";
          const channelPatterns = [
            /"ownerText":\{"runs":\[\{"text":"([^"]+)"\}\]\}/,
            /"channelName":"([^"]+)"/,
            /"author":"([^"]+)"/,
            /"uploader":"([^"]+)"/
          ];
          
          for (const pattern of channelPatterns) {
            const match = html.match(pattern);
            if (match && match[1]) {
              author = match[1];
              break;
            }
          }
          
          // Extract duration
          let durationSeconds = 330;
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
                durationSeconds = Math.floor(duration / 1000);
              } else {
                durationSeconds = duration;
              }
              break;
            }
          }
          
          const duration = formatDuration(durationSeconds);
          
          // Calculate realistic file sizes
          const formats = [
            { 
              quality: "1080p", 
              format: "MP4", 
              size: calculateFileSize("1080p", durationSeconds, "MP4"), 
              itag: 137 
            },
            { 
              quality: "720p", 
              format: "MP4", 
              size: calculateFileSize("720p", durationSeconds, "MP4"), 
              itag: 136 
            },
            { 
              quality: "480p", 
              format: "MP4", 
              size: calculateFileSize("480p", durationSeconds, "MP4"), 
              itag: 135 
            },
            { 
              quality: "360p", 
              format: "MP4", 
              size: calculateFileSize("360p", durationSeconds, "MP4"), 
              itag: 134 
            },
            { 
              quality: "Audio Only", 
              format: "MP3", 
              size: calculateFileSize("Audio Only", durationSeconds, "MP3"), 
              itag: 140 
            },
          ];
          
          videoInfo = {
            title: title,
            author: author,
            duration: duration,
            thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
            formats: formats
          };
        } else {
          throw new Error('Failed to fetch YouTube page');
        }
      } catch (error) {
        console.error('Direct page scraping also failed, using fallback:', error);
        
        // Final fallback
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
    }

    return NextResponse.json(videoInfo);
  } catch (error) {
    console.error('Error fetching video info:', error);
    return NextResponse.json({ error: 'Failed to fetch video information. Please check the URL and try again.' }, { status: 500 });
  }
}
