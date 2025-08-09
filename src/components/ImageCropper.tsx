
'use client';

import { useState, useRef, useEffect } from 'react';
import ReactCrop, { type Crop, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';

interface ImageCropperProps {
  imageFile: File;
  onCropComplete: (file: File | null) => void;
}

const ASPECT_RATIO = 4 / 3;
const MIN_WIDTH = 400;

export function ImageCropper({ imageFile, onCropComplete }: ImageCropperProps) {
  const [crop, setCrop] = useState<Crop>();
  const [imgSrc, setImgSrc] = useState('');
  const imgRef = useRef<HTMLImageElement>(null);
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    if (imageFile) {
        const fileUrl = URL.createObjectURL(imageFile);
        setImgSrc(fileUrl);
        // Clean up the object URL on unmount
        return () => URL.revokeObjectURL(fileUrl);
    }
  }, [imageFile]);


  function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const { width, height } = e.currentTarget;
    const crop = makeAspectCrop(
      {
        unit: '%',
        width: 90,
      },
      ASPECT_RATIO,
      width,
      height
    );
    const centeredCrop = centerCrop(crop, width, height);
    setCrop(centeredCrop);
  }

  function handleCrop() {
    if (!imgRef.current || !crop || !crop.width || !crop.height) {
      onCropComplete(null);
      return;
    }

    const canvas = document.createElement('canvas');
    const scaleX = imgRef.current.naturalWidth / imgRef.current.width;
    const scaleY = imgRef.current.naturalHeight / imgRef.current.height;

    canvas.width = crop.width * scaleX;
    canvas.height = crop.height * scaleY;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      onCropComplete(null);
      return;
    }

    ctx.drawImage(
      imgRef.current,
      crop.x * scaleX,
      crop.y * scaleY,
      crop.width * scaleX,
      crop.height * scaleY,
      0,
      0,
      crop.width * scaleX,
      crop.height * scaleY
    );

    canvas.toBlob((blob) => {
      if (blob) {
        const croppedFile = new File([blob], imageFile.name, { type: imageFile.type });
        onCropComplete(croppedFile);
      } else {
        onCropComplete(null);
      }
      setIsOpen(false);
    }, imageFile.type);
  }

  function handleClose() {
    setIsOpen(false);
    onCropComplete(null);
  }

  return (
     <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Crop your Image</DialogTitle>
            </DialogHeader>
             {imgSrc && (
                <ReactCrop
                    crop={crop}
                    onChange={c => setCrop(c)}
                    aspect={ASPECT_RATIO}
                    minWidth={MIN_WIDTH}
                >
                    <img ref={imgRef} src={imgSrc} onLoad={onImageLoad} alt="Crop preview" style={{ maxHeight: '70vh' }}/>
                </ReactCrop>
            )}
            <DialogFooter>
                <Button variant="outline" onClick={handleClose}>Cancel</Button>
                <Button onClick={handleCrop}>Crop and Use Image</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
  );
}
