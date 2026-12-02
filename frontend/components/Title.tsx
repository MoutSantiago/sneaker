import { TitleProps } from '@/types';

/**
 * Componente Title que muestra un título principal y un subtítulo opcional.
 *
 * @component
 * @param {TitleProps} props - Props del título
 * @param {string} props.title - Texto del título principal
 * @param {string} [props.subtitle] - Texto del subtítulo opcional
 * @returns {JSX.Element} Un div conteniendo un h3 de título y un p de subtítulo opcional
 */
export default function Title({ title, subtitle }: TitleProps) {
  return (
    <div data-testid="title">
      <h3 className='title' data-testid="title-main">{title}</h3>
      {subtitle ? <p className='subtitle' data-testid="title-subtitle">{subtitle}</p> : undefined}
    </div>
  );
}
