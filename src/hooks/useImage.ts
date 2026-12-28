import { useCallback, useMemo } from 'react';
import { useImageStore } from '@/store/imageStore';
import { Image } from '@/types';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'));
    reader.onabort = () => reject(new Error('File reading aborted'));
    reader.readAsDataURL(file);
  });
}

function getImageSize(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const image = new window.Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => resolve({ width: 0, height: 0 });
    image.src = url;
  });
}

export function useImage() {
  const {
    images: rawImages,
    currentImage,
    searchQuery,
    selectedTags,
    isLoading,
    error,
    addImage,
    deleteImage,
    setCurrentImage,
    setSearchQuery,
    setSelectedTags,
    setLoading,
    setError,
    clearError
  } = useImageStore();

  const filteredImages = useMemo(() => {
    let result = rawImages;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (img) =>
          img.title.toLowerCase().includes(query) ||
          img.description.toLowerCase().includes(query)
      );
    }
    if (selectedTags.length > 0) {
      result = result.filter((img) =>
        selectedTags.some((tag) => img.tags.includes(tag))
      );
    }
    return result;
  }, [rawImages, searchQuery, selectedTags]);

  const allTags = useMemo(
    () => Array.from(new Set(rawImages.flatMap((img) => img.tags))),
    [rawImages]
  );

  const uploadImage = useCallback(async (file: File): Promise<Image | null> => {
    if (!file.type.startsWith('image/')) {
      setError('Only image files can be uploaded');
      return null;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError('Image size must not exceed 10 MB');
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      const url = await readFileAsDataUrl(file);
      const { width, height } = await getImageSize(url);
      const newImage: Image = {
        id: Date.now().toString(),
        title: file.name,
        url,
        description: '',
        tags: [],
        createdAt: new Date().toISOString(),
        width,
        height,
        size: file.size
      };

      addImage(newImage);
      // 清空筛选条件，避免新上传的图片被当前搜索/标签过滤掉而“看起来上传失败”
      setSearchQuery('');
      setSelectedTags([]);
      setLoading(false);
      return newImage;
    } catch {
      setError('Failed to upload image');
      setLoading(false);
      return null;
    }
  }, [addImage, setError, setLoading, setSearchQuery, setSelectedTags]);

  const searchImages = useCallback((query: string) => {
    setSearchQuery(query);
  }, [setSearchQuery]);

  const filterImages = useCallback((tags: string[]) => {
    setSelectedTags(tags);
  }, [setSelectedTags]);

  const removeImage = useCallback((id: string) => {
    deleteImage(id);
  }, [deleteImage]);

  const selectImage = useCallback((image: Image) => {
    setCurrentImage(image);
  }, [setCurrentImage]);

  const handleClearError = useCallback(() => {
    clearError();
  }, [clearError]);

  return {
    images: filteredImages,
    allTags,
    currentImage,
    searchQuery,
    selectedTags,
    isLoading,
    error,
    uploadImage,
    searchImages,
    filterImages,
    removeImage,
    selectImage,
    setCurrentImage,
    clearError: handleClearError
  };
}