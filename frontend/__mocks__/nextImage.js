import React from 'react';

const NextImage = (props) => {
  const { src, alt, className, fill, priority, ...rest } = props;
  return React.createElement('img', {
    src,
    alt,
    className,
    'data-testid': 'next-image',
    ...rest,
  });
};

export default NextImage;