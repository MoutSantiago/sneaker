import { TitleProps } from '@/types';

export default function Title({ title, subtitle }: TitleProps) {
  return (
    <div>
      <h3 className='title'>{title}</h3>
      {subtitle ? <p className='subtitle'>{subtitle}</p> : undefined}
    </div>
  );
}
