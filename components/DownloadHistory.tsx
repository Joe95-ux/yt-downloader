"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trash2, Download, Clock } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface DownloadItem {
  id: string;
  title: string;
  author: string;
  thumbnail: string;
  format: string;
  quality: string;
  size: string;
  downloadedAt: string;
  url: string;
}

export default function DownloadHistory() {
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load downloads from localStorage
    const savedDownloads = localStorage.getItem('youtube-downloads');
    if (savedDownloads) {
      setDownloads(JSON.parse(savedDownloads));
    }
    setLoading(false);
  }, []);

  const clearHistory = () => {
    setDownloads([]);
    localStorage.removeItem('youtube-downloads');
  };

  const removeDownload = (id: string) => {
    const updatedDownloads = downloads.filter(download => download.id !== id);
    setDownloads(updatedDownloads);
    localStorage.setItem('youtube-downloads', JSON.stringify(updatedDownloads));
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Download History</CardTitle>
          <CardDescription>Your downloaded videos</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">Loading...</div>
        </CardContent>
      </Card>
    );
  }

  if (downloads.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Download History</CardTitle>
          <CardDescription>Your downloaded videos</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertDescription>
              No downloads yet. Start downloading videos to see them here!
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Download History</CardTitle>
            <CardDescription>Your downloaded videos ({downloads.length})</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={clearHistory}>
            <Trash2 className="w-4 h-4 mr-2" />
            Clear All
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {downloads.map((download) => (
            <div
              key={download.id}
              className="flex items-center gap-4 p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <img
                src={download.thumbnail}
                alt={download.title}
                className="w-16 h-12 object-cover rounded"
              />
              <div className="flex-1 min-w-0">
                <h4 className="font-medium truncate">{download.title}</h4>
                <p className="text-sm text-gray-500 truncate">{download.author}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className="text-xs">
                    {download.quality}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {download.format}
                  </Badge>
                  <span className="text-xs text-gray-500">{download.size}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(download.downloadedAt).toLocaleDateString()}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(download.url, '_blank')}
                >
                  <Download className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => removeDownload(download.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
