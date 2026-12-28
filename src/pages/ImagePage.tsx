import { useEffect } from 'react';
import { ImageGallery } from '../components/ImageGallery';
import { ImageDetails } from '../components/ImageDetails';
import { useImage } from '../hooks/useImage';
import { useImageStore } from '../store/imageStore';
import { mockImages } from '../data/mockData';

export function ImagePage() {
  const { currentImage, setCurrentImage } = useImage();

  useEffect(() => {
    const store = useImageStore.getState();
    if (store.images.length === 0) {
      useImageStore.setState({ images: mockImages });
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white">
      <ImageGallery />
      {currentImage && (
        <ImageDetails 
          image={currentImage} 
          onClose={() => setCurrentImage(null)} 
        />
      )}
    </div>
  );
}