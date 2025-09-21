import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Settings, SkipBack, SkipForward } from 'lucide-react';
import { HLSVideoPlayer } from '../../utils/videoPlayer';
import type { VideoPlayerOptions, SubtitleTrack } from '../../utils/videoPlayer';

interface VideoPlayerProps {
  src: string;
  poster?: string;
  title?: string;
  subtitles?: SubtitleTrack[];
  onProgress?: (progress: number) => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  autoplay?: boolean;
  segments?: {
    baseUrl: string;
    totalSegments: number;
  };
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  src,
  poster,
  title,
  subtitles = [],
  onProgress,
  onTimeUpdate,
  autoplay = false,
  segments
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [currentSubtitle, setCurrentSubtitle] = useState<string>('');
  const [hlsPlayer, setHlsPlayer] = useState<HLSVideoPlayer | null>(null);
  const hideControlsTimer = useRef<NodeJS.Timeout>();

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Initialize HLS player if segments are provided
    if (segments) {
      const player = new HLSVideoPlayer(video, segments.baseUrl, segments.totalSegments);
      setHlsPlayer(player);
      
      return () => {
        player.destroy();
      };
    } else {
      video.src = src;
    }

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
    };

    const handleTimeUpdate = () => {
      const current = video.currentTime;
      const total = video.duration;
      setCurrentTime(current);
      
      if (onProgress && total > 0) {
        onProgress((current / total) * 100);
      }
      
      if (onTimeUpdate) {
        onTimeUpdate(current, total);
      }
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
    };
  }, [src, segments, onProgress, onTimeUpdate]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const handleVolumeChange = (newVolume: number) => {
    const video = videoRef.current;
    if (!video) return;

    video.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    const progressBar = e.currentTarget;
    if (!video || !progressBar) return;

    const rect = progressBar.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const seekTime = pos * duration;
    
    if (hlsPlayer) {
      hlsPlayer.seekTo(seekTime);
    } else {
      video.currentTime = seekTime;
    }
  };

  const skipForward = () => {
    const video = videoRef.current;
    if (!video) return;
    
    const newTime = Math.min(video.currentTime + 10, duration);
    if (hlsPlayer) {
      hlsPlayer.seekTo(newTime);
    } else {
      video.currentTime = newTime;
    }
  };

  const skipBackward = () => {
    const video = videoRef.current;
    if (!video) return;
    
    const newTime = Math.max(video.currentTime - 10, 0);
    if (hlsPlayer) {
      hlsPlayer.seekTo(newTime);
    } else {
      video.currentTime = newTime;
    }
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const formatTime = (time: number) => {
    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = Math.floor(time % 60);
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (hideControlsTimer.current) {
      clearTimeout(hideControlsTimer.current);
    }
    hideControlsTimer.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
      }
    }, 3000);
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full bg-black ${isFullscreen ? 'h-screen' : 'aspect-video'} group`}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
    >
      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        poster={poster}
        autoPlay={autoplay}
        playsInline
        onClick={togglePlay}
      >
        {subtitles.map((subtitle, index) => (
          <track
            key={index}
            kind="subtitles"
            src={subtitle.src}
            srcLang={subtitle.language}
            label={subtitle.label}
            default={subtitle.default}
          />
        ))}
      </video>

      {/* Loading spinner */}
      {!duration && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-red-500"></div>
        </div>
      )}

      {/* Play button overlay */}
      {!isPlaying && duration > 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <button
            onClick={togglePlay}
            className="bg-red-600 hover:bg-red-700 rounded-full p-6 transition-colors"
          >
            <Play className="h-12 w-12 text-white fill-white" />
          </button>
        </div>
      )}

      {/* Controls */}
      <div className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
        {/* Progress bar */}
        <div
          className="w-full h-2 bg-white/20 rounded-full cursor-pointer mb-4 group/progress"
          onClick={handleSeek}
        >
          <div
            className="h-full bg-red-600 rounded-full relative transition-all duration-150 group-hover/progress:h-3"
            style={{ width: `${(currentTime / duration) * 100}%` }}
          >
            <div className="absolute right-0 top-1/2 transform -translate-y-1/2 w-4 h-4 bg-red-600 rounded-full opacity-0 group-hover/progress:opacity-100 transition-opacity"></div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          {/* Left controls */}
          <div className="flex items-center gap-4">
            <button
              onClick={togglePlay}
              className="text-white hover:text-red-500 transition-colors"
            >
              {isPlaying ? <Pause className="h-8 w-8" /> : <Play className="h-8 w-8" />}
            </button>

            <button
              onClick={skipBackward}
              className="text-white hover:text-red-500 transition-colors"
            >
              <SkipBack className="h-6 w-6" />
            </button>

            <button
              onClick={skipForward}
              className="text-white hover:text-red-500 transition-colors"
            >
              <SkipForward className="h-6 w-6" />
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleMute}
                className="text-white hover:text-red-500 transition-colors"
              >
                {isMuted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="w-20 accent-red-600"
              />
            </div>

            <span className="text-white text-sm">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-4">
            {title && (
              <span className="text-white font-medium">{title}</span>
            )}
            
            <div className="relative">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="text-white hover:text-red-500 transition-colors"
              >
                <Settings className="h-6 w-6" />
              </button>
              
              {showSettings && (
                <div className="absolute bottom-full right-0 mb-2 bg-black/90 rounded-lg p-3 min-w-48">
                  <div className="text-white text-sm space-y-2">
                    <div>
                      <label className="block mb-1">Qualité</label>
                      <select 
                        className="w-full bg-gray-700 text-white rounded px-2 py-1"
                        onChange={(e) => hlsPlayer?.setQuality(e.target.value)}
                      >
                        <option value="v1-a1">HD</option>
                        <option value="v2-a1">720p</option>
                        <option value="v3-a1">480p</option>
                      </select>
                    </div>
                    
                    {subtitles.length > 0 && (
                      <div>
                        <label className="block mb-1">Sous-titres</label>
                        <select 
                          className="w-full bg-gray-700 text-white rounded px-2 py-1"
                          value={currentSubtitle}
                          onChange={(e) => setCurrentSubtitle(e.target.value)}
                        >
                          <option value="">Aucun</option>
                          {subtitles.map((subtitle, index) => (
                            <option key={index} value={subtitle.language}>
                              {subtitle.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={toggleFullscreen}
              className="text-white hover:text-red-500 transition-colors"
            >
              <Maximize className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};