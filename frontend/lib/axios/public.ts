import axios from 'axios';

/**
 * instancia publica de axios que no realiza validaciones de autorización.
 */
export const apiPublic = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 10000,
});
