import type { FC, ReactNode } from 'react';
import { withPublicPath } from '../../utils.ts';

export interface HelmetProps {
  headScripts?: string[];
  children?: ReactNode;
}

export const Helmet: FC<HelmetProps> = ({ children, headScripts }) => {
  return (
    <html>
      <head>
        <meta charSet='UTF-8' />
        <meta name='viewport' content='width=device-width, initial-scale=1.0' />

        <title>Documentation | @krutoo/utils</title>
        <meta name='description' content='Set of useful utils for JavaScript/TypeScript projects' />
        <link rel='icon' href={withPublicPath('./public/favicon.svg')} type='image/svg+xml' />

        {headScripts?.map((content, index) => (
          <script key={index} dangerouslySetInnerHTML={{ __html: content }} />
        ))}
      </head>
      <body>{children}</body>
    </html>
  );
};
