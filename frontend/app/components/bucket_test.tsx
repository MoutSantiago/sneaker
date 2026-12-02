'use client';

import { useState } from 'react';
import { uploadImage, deleteImage } from '@/lib/images';

interface ImageUploadFormProps {
  onUploadSuccess?: (data: { id: number; url: string }) => void;
}

export default function ImageUploadForm({ onUploadSuccess }: ImageUploadFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [folder, setFolder] = useState<'products' | 'avatars' | 'posts'>('products');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ id: number; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError(null);
    setResult(null);

    try {
      const data = await uploadImage(file, folder);
      setResult({ id: data.id, url: data.url });
      onUploadSuccess?.({ id: data.id, url: data.url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!result) return;

    try {
      await deleteImage(folder, result.id);
      setResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '500px', margin: '0 auto' }}>
      <h1>Test Image Upload</h1>

      <form
        onSubmit={handleUpload}
        style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
      >
        <div>
          <label htmlFor='folder' style={{ display: 'block', marginBottom: '0.5rem' }}>
            Carpeta:
          </label>
          <select
            id='folder'
            value={folder}
            onChange={(e) => setFolder(e.target.value as 'products' | 'avatars' | 'posts')}
          >
            <option value='products'>Products</option>
            <option value='avatars'>Avatars</option>
            <option value='posts'>Posts</option>
          </select>
        </div>

        <div>
          <label htmlFor='file' style={{ display: 'block', marginBottom: '0.5rem' }}>
            Imagen:
          </label>
          <input
            id='file'
            type='file'
            accept='image/*'
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            disabled={uploading}
          />
        </div>

        <button type='submit' disabled={uploading || !file}>
          {uploading ? 'Subiendo...' : 'Subir imagen'}
        </button>
      </form>

      {error && <div style={{ color: 'red', marginTop: '1rem' }}>Error: {error}</div>}

      {result && (
        <div style={{ marginTop: '1rem', padding: '1rem', border: '1px solid #ccc' }}>
          <h3>Imagen subida:</h3>
          <p>ID: {result.id}</p>
          <p>URL: {result.url}</p>
          <img src={result.url} alt='Uploaded' style={{ maxWidth: '300px', maxHeight: '300px' }} />
          <button onClick={handleDelete} style={{ marginTop: '0.5rem' }}>
            Eliminar imagen
          </button>
        </div>
      )}
    </div>
  );
}
