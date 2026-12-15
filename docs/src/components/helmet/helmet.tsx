import type { ReactNode } from 'react';
import { withPublicPath } from '../../utils.ts';

export interface HelmetProps {
  children?: ReactNode;
}

export function Helmet({ children }: HelmetProps) {
  return (
    <html>
      <head>
        <meta charSet='UTF-8' />
        <meta name='viewport' content='width=device-width, initial-scale=1.0' />
        <title>Documentation | @krutoo/utils</title>
        <meta name='description' content='Set of useful utils for JavaScript/TypeScript projects' />
        <link rel='icon' href={withPublicPath('./public/favicon.svg')} type='image/svg+xml' />
      </head>
      <body>{children}</body>
    </html>
  );
}
