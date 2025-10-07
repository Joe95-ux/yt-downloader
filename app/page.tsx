"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Download, Play, Music, Video, Link as LinkIcon, Clock, User, History } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DownloadHistory from "@/components/DownloadHistory";
import { toast } from "sonner";

interface VideoInfo {
  title: string;
  author: string;
  duration: string;
  thumbnail: string;
  formats: Array<{
    quality: string;
    format: string;
    size: string;
    itag?: number;
  }>;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("video");

  const handleUrlSubmit = async () => {
    if (!url.trim()) {
      setError("Please enter a YouTube URL");
      toast.error("Please enter a YouTube URL", {
        description: "Paste a valid YouTube video URL to get started"
      });
      return;
    }

    setLoading(true);
    setError("");
    const loadingToast = toast.loading("Fetching video information...", {
      description: "Getting video details and available formats"
    });
    
    try {
      const response = await fetch('/api/video-info', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch video information');
      }

      const data = await response.json();
      setVideoInfo(data);
      
      // Reset download state when new video is loaded
      setDownloading(false);
      setDownloadProgress(0);
      
      toast.dismiss(loadingToast);
      toast.success("Video information loaded!", {
        description: `Found ${data.formats.length} available formats`
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch video information";
      setError(errorMessage);
      toast.dismiss(loadingToast);
      toast.error("Failed to load video", {
        description: errorMessage
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (format: string, itag?: number) => {
    if (!videoInfo) return;
    
    setDownloading(true);
    setDownloadProgress(0);
    
    // Get the actual format info to calculate real size
    const formatInfo = videoInfo.formats.find(f => f.itag === itag);
    let actualSize = 'Unknown';
    
    if (formatInfo) {
      actualSize = formatInfo.size;
    } else {
      // Fallback: try to find by quality and format type
      const fallbackFormat = videoInfo.formats.find(f => 
        f.quality === format && 
        ((format.includes('Audio') && f.format === 'MP3') || 
         (!format.includes('Audio') && f.format === 'MP4'))
      );
      if (fallbackFormat) {
        actualSize = fallbackFormat.size;
      } else {
        // Last resort: use the first available format of the right type
        const anyFormat = videoInfo.formats.find(f => 
          format.includes('Audio') ? f.format === 'MP3' : f.format === 'MP4'
        );
        if (anyFormat) {
          actualSize = anyFormat.size;
        }
      }
    }
    
    // Create YouTube-style download toast
    const downloadToast = toast.loading(`Downloading ${format}`, {
      description: `Preparing download...`,
      duration: Infinity, // Keep toast open during download
      action: {
        label: "Cancel",
        onClick: () => {
          setDownloading(false);
          setDownloadProgress(0);
          toast.dismiss(downloadToast);
        }
      }
    });
    
    try {
      // Create download item for history with real size from the selected format
      const downloadItem = {
        id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`, // Unique ID
        title: videoInfo.title,
        author: videoInfo.author,
        thumbnail: videoInfo.thumbnail,
        format: format.includes('Audio') ? 'MP3' : 'MP4',
        quality: format,
        size: actualSize, // This now uses the real size from the API
        downloadedAt: new Date().toISOString(),
        url: url
      };
      
      // Save to download history first
      const existingDownloads = JSON.parse(localStorage.getItem('youtube-downloads') || '[]');
      // Check if this exact download already exists
      const exists = existingDownloads.some((item: typeof downloadItem) => 
        item.title === downloadItem.title && 
        item.quality === downloadItem.quality && 
        item.format === downloadItem.format
      );
      
      if (!exists) {
        existingDownloads.unshift(downloadItem);
        localStorage.setItem('youtube-downloads', JSON.stringify(existingDownloads));
      }

      // Create download URL with proper parameters including quality
      const downloadUrl = `/api/download?url=${encodeURIComponent(url)}&format=${encodeURIComponent(format.includes('Audio') ? 'MP3' : 'MP4')}&quality=${encodeURIComponent(format)}`;
      
      // Simulate download progress with toast updates
      const interval = setInterval(() => {
        setDownloadProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setDownloading(false);
            
            // Update toast to show completion
            toast.dismiss(downloadToast);
            toast.success("Download completed!", {
              description: `${format} file saved to your device`,
              duration: 4000
            });
            
            // Clear success message and reset state after 3 seconds
            setTimeout(() => {
              setDownloading(false);
              setDownloadProgress(0);
            }, 3000);
            return 100;
          }
          
          // Update toast with progress
          const progress = Math.round(prev);
          let statusMessage = "Preparing download...";
          
          if (prev < 20) {
            statusMessage = "Connecting to server...";
          } else if (prev < 50) {
            statusMessage = "Downloading video data...";
          } else if (prev < 80) {
            statusMessage = "Processing video...";
          } else {
            statusMessage = "Finalizing download...";
          }
          
          // Update the toast with progress
          toast.loading(`Downloading ${format}`, {
            id: downloadToast,
            description: `${statusMessage} (${progress}%)`,
            duration: Infinity,
            action: {
              label: "Cancel",
              onClick: () => {
                clearInterval(interval);
                setDownloading(false);
                setDownloadProgress(0);
                toast.dismiss(downloadToast);
              }
            }
          });
          
          return prev + Math.random() * 15 + 5; // More realistic progress
        });
      }, 300);
      
      // Trigger actual download
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `${videoInfo.title.replace(/[^\w\s-]/g, '').replace(/\s+/g, '_').substring(0, 50)}.${format.includes('Audio') ? 'mp3' : 'mp4'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to download video";
      setError(errorMessage);
      setDownloading(false);
      setDownloadProgress(0);
      toast.dismiss(downloadToast);
      
      // Show specific error messages for common issues
      if (errorMessage.includes('No such format found')) {
        toast.error("Format not available", {
          description: "The selected quality is not available for this video. Try a different quality."
        });
      } else if (errorMessage.includes('No suitable format found')) {
        toast.error("No formats available", {
          description: "This video may be private, age-restricted, or unavailable for download."
        });
      } else if (errorMessage.includes('403') || errorMessage.includes('Status code: 403')) {
        toast.error("Access denied", {
          description: "YouTube blocked the request. This video may be restricted, private, or unavailable for download."
        });
      } else {
        toast.error("Download failed", {
          description: errorMessage
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          

          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              YouTube Downloader
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-300">
              Download YouTube videos and playlists with ease
            </p>
          </div>

          {/* Main Content */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="video" className="flex items-center gap-2">
                <Video className="w-4 h-4" />
                Single Video
              </TabsTrigger>
              <TabsTrigger value="playlist" className="flex items-center gap-2">
                <Play className="w-4 h-4" />
                Playlist
              </TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-2">
                <History className="w-4 h-4" />
                History
              </TabsTrigger>
            </TabsList>

            <TabsContent value="video" className="space-y-6">
              {/* URL Input */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <LinkIcon className="w-5 h-5" />
                    Enter YouTube URL
                  </CardTitle>
                  <CardDescription>
                    Paste the YouTube video URL you want to download
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="flex-1"
                    />
                    <Button 
                      onClick={handleUrlSubmit} 
                      disabled={loading}
                      className="px-6"
                    >
                      {loading ? "Loading..." : "Get Info"}
                    </Button>
                  </div>
                  
                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>

              {/* Video Information */}
              {videoInfo && (
                <Card>
                  <CardHeader>
                    <CardTitle>Video Information</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-4 mb-4">
                      <img
                        src={videoInfo.thumbnail}
                        alt="Video thumbnail"
                        className="w-32 h-20 object-cover rounded"
                      />
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg mb-2">{videoInfo.title}</h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-300">
                          <span className="flex items-center gap-1">
                            <User className="w-4 h-4" />
                            {videoInfo.author}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {videoInfo.duration}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-medium">Available Formats:</h4>
                      <div className="grid gap-2">
                        {videoInfo.formats.map((format, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
                          >
                            <div className="flex items-center gap-3">
                              {format.format === "MP3" ? (
                                <Music className="w-5 h-5 text-green-500" />
                              ) : (
                                <Video className="w-5 h-5 text-blue-500" />
                              )}
                              <div>
                                <div className="font-medium">{format.quality}</div>
                                <div className="text-sm text-gray-500">{format.format}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary">{format.size}</Badge>
                              <Button
                                size="sm"
                                onClick={() => handleDownload(format.quality, format.itag)}
                                disabled={downloading}
                              >
                                <Download className="w-4 h-4 mr-1" />
                                Download
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="playlist" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Playlist Download</CardTitle>
                  <CardDescription>
                    Download entire YouTube playlists
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8 text-gray-500">
                    Playlist download feature coming soon...
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="history" className="space-y-6">
              <DownloadHistory />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
