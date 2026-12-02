import { uploadImage, deleteImage } from './images';
import { apiPublic } from './axios/public';

// Mock axios
jest.mock('./axios/public', () => ({
  apiPublic: {
    post: jest.fn(),
    delete: jest.fn(),
  },
}));

const mockApiPublic = apiPublic as jest.Mocked<typeof apiPublic>;

describe('lib/images', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('uploadImage', () => {
    it('should upload image and return response data', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      const mockResponse = {
        id: 1,
        key: 'products/test-key.webp',
        url: 'https://example.com/products/test-key.webp',
        width: 800,
        height: 600,
        size: 123456,
      };

      mockApiPublic.post.mockResolvedValue({ data: mockResponse });

      const result = await uploadImage(mockFile, 'products');

      expect(mockApiPublic.post).toHaveBeenCalledWith('/images', expect.any(FormData), {
        params: { folder: 'products' },
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when upload fails', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' });

      mockApiPublic.post.mockRejectedValue(new Error('Network error'));

      await expect(uploadImage(mockFile, 'products')).rejects.toThrow('Network error');
    });
  });

  describe('deleteImage', () => {
    it('should delete image with correct folder and id', async () => {
      mockApiPublic.delete.mockResolvedValue({ data: undefined });

      await deleteImage('products', 1);

      expect(mockApiPublic.delete).toHaveBeenCalledWith('/images/products/1');
    });

    it('should throw error when delete fails', async () => {
      mockApiPublic.delete.mockRejectedValue(new Error('Not found'));

      await expect(deleteImage('products', 1)).rejects.toThrow('Not found');
    });
  });
});