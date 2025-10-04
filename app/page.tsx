"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Download, Play, Music, Video, Link as LinkIcon, Clock, User, History } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DownloadHistory from "@/components/DownloadHistory";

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
      return;
    }

    setLoading(true);
    setError("");
    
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch video information");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (format: string, itag?: number) => {
    if (!videoInfo) return;
    
    setDownloading(true);
    setDownloadProgress(0);
    
    try {
      const response = await fetch('/api/download', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          url, 
          format: format.includes('Audio') ? 'MP3' : 'MP4',
          itag 
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to initiate download');
      }

      const data = await response.json();
      
      // Simulate download progress
      const interval = setInterval(() => {
        setDownloadProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setDownloading(false);
            // Save to download history
            if (videoInfo) {
              const downloadItem = {
                id: Date.now().toString(),
                title: videoInfo.title,
                author: videoInfo.author,
                thumbnail: videoInfo.thumbnail,
                format: format.includes('Audio') ? 'MP3' : 'MP4',
                quality: format,
                size: format.includes('Audio') ? '8 MB' : '100 MB',
                downloadedAt: new Date().toISOString(),
                url: data.downloadUrl
              };
              
              const existingDownloads = JSON.parse(localStorage.getItem('youtube-downloads') || '[]');
              existingDownloads.unshift(downloadItem);
              localStorage.setItem('youtube-downloads', JSON.stringify(existingDownloads));
            }
            
            // In a real implementation, you would trigger the actual download here
            window.open(data.downloadUrl, '_blank');
            return 100;
          }
          return prev + 10;
        });
      }, 200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download video");
      setDownloading(false);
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

                    {downloading && (
                      <div className="mt-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">Downloading...</span>
                          <span className="text-sm text-gray-500">{downloadProgress}%</span>
                        </div>
                        <Progress value={downloadProgress} className="w-full" />
                      </div>
                    )}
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
