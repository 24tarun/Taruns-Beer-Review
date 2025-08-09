
'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Camera, RefreshCcw, Check, FlipHorizontal } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

interface CameraCaptureProps {
  onPhotoTaken: (file: File) => void;
}

export function CameraCapture({ onPhotoTaken }: CameraCaptureProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | undefined>(undefined);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startStream = useCallback(async (deviceId?: string) => {
    // Stop any existing stream
    if (videoRef.current && videoRef.current.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: deviceId ? { exact: deviceId } : undefined },
      });
      setHasCameraPermission(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      setHasCameraPermission(false);
      toast({
        variant: 'destructive',
        title: 'Camera Access Denied',
        description: 'Please enable camera permissions in your browser settings.',
      });
    }
  }, [toast]);

  useEffect(() => {
    if (open) {
      const getDevicesAndPermissions = async () => {
        try {
          // First, get permissions to be able to enumerate devices with labels
          await navigator.mediaDevices.getUserMedia({ video: true });
          
          const mediaDevices = await navigator.mediaDevices.enumerateDevices();
          const videoDevices = mediaDevices.filter(device => device.kind === 'videoinput');
          setDevices(videoDevices);
          
          if (videoDevices.length > 0) {
              const initialDeviceId = videoDevices.find(d => d.label.toLowerCase().includes('back'))?.deviceId || videoDevices[0].deviceId;
              setActiveDeviceId(initialDeviceId);
              startStream(initialDeviceId);
          } else {
             startStream(); // Fallback for devices with no list but a camera
          }
        } catch (error) {
          console.error('Error setting up camera:', error);
          setHasCameraPermission(false);
        }
      };
      getDevicesAndPermissions();
    } else {
      // Cleanup: stop video stream when dialog closes
      if (videoRef.current && videoRef.current.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      }
    }
  }, [open, startStream]);

  const switchCamera = () => {
    if (devices.length > 1) {
      const currentIndex = devices.findIndex(device => device.deviceId === activeDeviceId);
      const nextIndex = (currentIndex + 1) % devices.length;
      const nextDeviceId = devices[nextIndex].deviceId;
      setActiveDeviceId(nextDeviceId);
      startStream(nextDeviceId);
    }
  };

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        const dataUrl = canvas.toDataURL('image/png');
        setCapturedImage(dataUrl);
      }
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
  };

  const handleUsePhoto = () => {
    if (capturedImage) {
      fetch(capturedImage)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], 'captured-photo.png', { type: 'image/png' });
          onPhotoTaken(file);
          setOpen(false);
          setCapturedImage(null);
        });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon">
          <Camera />
          <span className="sr-only">Open Camera</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Take a Photo</DialogTitle>
        </DialogHeader>
        <div className="relative">
          {capturedImage ? (
            <img src={capturedImage} alt="Captured" className="w-full h-auto rounded-md" />
          ) : (
            <video ref={videoRef} className="w-full aspect-video rounded-md bg-black" autoPlay muted playsInline />
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>
        {hasCameraPermission === false && (
          <Alert variant="destructive">
            <AlertTitle>Camera Access Required</AlertTitle>
            <AlertDescription>
              Please allow camera access in your browser settings to use this feature.
            </AlertDescription>
          </Alert>
        )}
        <DialogFooter className="gap-2 sm:justify-center">
          {capturedImage ? (
            <>
              <Button variant="outline" onClick={handleRetake}>
                <RefreshCcw className="mr-2" /> Retake
              </Button>
              <Button onClick={handleUsePhoto}>
                <Check className="mr-2" /> Use Photo
              </Button>
            </>
          ) : (
            <div className="flex w-full justify-center items-center gap-2">
                <Button onClick={handleCapture} disabled={!hasCameraPermission} className="flex-grow">
                  <Camera className="mr-2" /> Capture
                </Button>
                {devices.length > 1 && (
                    <Button variant="outline" size="icon" onClick={switchCamera} disabled={!hasCameraPermission}>
                        <FlipHorizontal />
                        <span className="sr-only">Switch Camera</span>
                    </Button>
                )}
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
