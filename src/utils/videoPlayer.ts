export interface VideoPlayerOptions {
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
  poster?: string;
  subtitles?: SubtitleTrack[];
  qualities?: QualityLevel[];
}

export interface SubtitleTrack {
  language: string;
  label: string;
  src: string;
  default?: boolean;
}

export interface QualityLevel {
  label: string;
  resolution: string;
  bitrate: number;
}

export class HLSVideoPlayer {
  private video: HTMLVideoElement;
  private currentSegment: number = 1;
  private totalSegments: number;
  private baseUrl: string;
  private segmentDuration: number = 10;
  private loadedSegments: Set<number> = new Set();
  private preloadBuffer: number = 3;

  constructor(
    videoElement: HTMLVideoElement,
    baseUrl: string,
    totalSegments: number
  ) {
    this.video = videoElement;
    this.baseUrl = baseUrl;
    this.totalSegments = totalSegments;
    this.initializePlayer();
  }

  private initializePlayer() {
    this.video.addEventListener('timeupdate', this.handleTimeUpdate.bind(this));
    this.video.addEventListener('ended', this.handleVideoEnd.bind(this));
    this.video.addEventListener('error', this.handleError.bind(this));
    
    // Précharger les premiers segments
    this.preloadSegments();
  }

  private handleTimeUpdate() {
    const currentTime = this.video.currentTime;
    const expectedSegment = Math.floor(currentTime / this.segmentDuration) + 1;
    
    if (expectedSegment !== this.currentSegment && expectedSegment <= this.totalSegments) {
      this.switchToSegment(expectedSegment);
    }

    // Précharger les segments suivants
    this.preloadUpcomingSegments();
  }

  private async switchToSegment(segmentNumber: number) {
    try {
      const segmentUrl = this.buildSegmentUrl(segmentNumber);
      const currentTime = this.video.currentTime;
      const wasPlaying = !this.video.paused;

      // Charger le nouveau segment
      this.video.src = segmentUrl;
      this.video.currentTime = currentTime;
      
      if (wasPlaying) {
        await this.video.play();
      }

      this.currentSegment = segmentNumber;
      this.loadedSegments.add(segmentNumber);
      
      console.log(`Switched to segment ${segmentNumber}`);
    } catch (error) {
      console.error(`Error switching to segment ${segmentNumber}:`, error);
    }
  }

  private preloadSegments() {
    for (let i = 1; i <= Math.min(this.preloadBuffer, this.totalSegments); i++) {
      this.preloadSegment(i);
    }
  }

  private preloadUpcomingSegments() {
    const nextSegments = Math.min(this.currentSegment + this.preloadBuffer, this.totalSegments);
    
    for (let i = this.currentSegment + 1; i <= nextSegments; i++) {
      if (!this.loadedSegments.has(i)) {
        this.preloadSegment(i);
      }
    }
  }

  private preloadSegment(segmentNumber: number) {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = this.buildSegmentUrl(segmentNumber);
    document.head.appendChild(link);
    
    setTimeout(() => {
      document.head.removeChild(link);
    }, 30000); // Remove after 30 seconds
  }

  private buildSegmentUrl(segmentNumber: number): string {
    return this.baseUrl.replace(/seg-\d+/, `seg-${segmentNumber}`);
  }

  private handleVideoEnd() {
    console.log('Video playback ended');
    // Trigger analytics event
    this.reportPlaybackComplete();
  }

  private handleError(event: Event) {
    console.error('Video playback error:', event);
    // Try to recover by switching to next segment
    if (this.currentSegment < this.totalSegments) {
      this.switchToSegment(this.currentSegment + 1);
    }
  }

  private reportPlaybackComplete() {
    // Report to analytics service
    fetch('/api/analytics/playback-complete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        segmentsWatched: this.loadedSegments.size,
        totalSegments: this.totalSegments,
        completionRate: (this.loadedSegments.size / this.totalSegments) * 100
      })
    });
  }

  public seekTo(time: number) {
    const targetSegment = Math.floor(time / this.segmentDuration) + 1;
    this.switchToSegment(Math.min(targetSegment, this.totalSegments));
    this.video.currentTime = time % this.segmentDuration;
  }

  public setQuality(quality: string) {
    // Implementation for quality switching
    const qualityUrl = this.baseUrl.replace(/v1-a1/, quality);
    this.baseUrl = qualityUrl;
    this.switchToSegment(this.currentSegment);
  }

  public destroy() {
    this.video.removeEventListener('timeupdate', this.handleTimeUpdate);
    this.video.removeEventListener('ended', this.handleVideoEnd);
    this.video.removeEventListener('error', this.handleError);
  }
}